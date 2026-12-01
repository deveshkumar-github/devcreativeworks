import { deriveClientReferralCode } from "@/lib/referral-meta";
import { normalizeJourneyStages, type JourneyStage } from "@/lib/journey-meta";

export type ClientReferralSnapshot = {
  id: string;
  enquiry_id: string;
  referral_code: string;
  business_name: string;
  contact_person: string;
  interested_services: string[];
  status: string;
  assigned_to: string;
  created_at: string;
  updated_at: string;
};

export type PaymentProofStatus = "pending" | "verified" | "rejected";

export type PaymentProof = {
  id: string;
  installment_id?: string | null;
  installment_label: string;
  amount: number;
  screenshot_url: string;
  utr_ref?: string;
  note?: string;
  status: PaymentProofStatus;
  admin_note?: string;
  submitted_at: string;
  verified_at?: string | null;
};

export type PortalMeta = {
  portal_uid?: string;
  client_phones?: string[];
  referral_code?: string;
  referral_created_at?: string;
  referral_snapshots?: ClientReferralSnapshot[];
  journey_stages?: JourneyStage[];
  payment_proofs?: PaymentProof[];
};

const META_MARKER = "__dcw_portal_meta__";

/** Normalize phone number to digits (and extract last 10 digits for flexible country-code matching). */
export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function phoneMatches(input: string, allotted: string): boolean {
  const a = normalizePhone(input);
  const b = normalizePhone(allotted);
  if (!a || !b || a.length < 7 || b.length < 7) return false;
  if (a === b) return true;
  if (a.length >= 10 && b.length >= 10) {
    return a.slice(-10) === b.slice(-10);
  }
  return false;
}

export function parsePhoneList(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Generate a clean, unique, human-friendly UID (e.g., "dcw-8f3k2m9p"). */
export function generatePortalUid(seed?: string): string {
  const cleanSeed = (seed || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 6);
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return cleanSeed ? `${cleanSeed}-${rand}` : `cp-${rand}`;
}

export type NoteItem = {
  title?: string;
  body: string;
  tone?: "info" | "warning";
  [key: string]: unknown;
};

/**
 * Extracts client portal access metadata (`portal_uid` & `client_phones`) from a payment row,
 * supporting both dedicated DB columns (if present) and embedded metadata in `dashboard_notes`,
 * while returning only visible client notes.
 */
export function extractPortalData(row: Record<string, unknown>): {
  portalUid: string;
  clientPhones: string[];
  referralCode: string;
  referralCreatedAt: string;
  referralSnapshots: ClientReferralSnapshot[];
  journeyStages: JourneyStage[];
  paymentProofs: PaymentProof[];
  visibleNotes: Array<{ title?: string; body: string; tone?: "info" | "warning" }>;
} {
  const rawNotes = Array.isArray(row.dashboard_notes) ? (row.dashboard_notes as NoteItem[]) : [];
  let meta: PortalMeta = {};
  const visibleNotes: Array<{ title?: string; body: string; tone?: "info" | "warning" }> = [];

  for (const item of rawNotes) {
    if (item && item.title === META_MARKER) {
      try {
        meta = JSON.parse(String(item.body || "{}")) as PortalMeta;
      } catch {
        meta = {};
      }
    } else if (item && typeof item.body === "string") {
      visibleNotes.push({
        title: typeof item.title === "string" ? item.title : undefined,
        body: item.body,
        tone: item.tone === "warning" ? "warning" : "info",
      });
    }
  }

  const colPhones =
    typeof row.client_phone === "string" && row.client_phone.trim()
      ? parsePhoneList(row.client_phone)
      : [];
  const metaPhones = Array.isArray(meta.client_phones)
    ? meta.client_phones.map((p) => String(p).trim()).filter(Boolean)
    : [];

  const clientPhones = Array.from(new Set([...colPhones, ...metaPhones]));
  const portalUid =
    (typeof row.portal_uid === "string" && row.portal_uid.trim()) ||
    (typeof meta.portal_uid === "string" && meta.portal_uid.trim()) ||
    (typeof row.id === "string" ? row.id : "");

  const referralCode =
    (typeof row.referral_code === "string" && row.referral_code.trim().toUpperCase()) ||
    (typeof meta.referral_code === "string" && meta.referral_code.trim().toUpperCase()) ||
    deriveClientReferralCode(row);

  const referralCreatedAt =
    (typeof row.referral_created_at === "string" && row.referral_created_at) ||
    (typeof meta.referral_created_at === "string" && meta.referral_created_at) ||
    (typeof row.created_at === "string" ? row.created_at : new Date().toISOString());

  const referralSnapshots = Array.isArray(meta.referral_snapshots) ? meta.referral_snapshots : [];
  const journeyStages = normalizeJourneyStages(
    Array.isArray(row.journey_roadmap) ? row.journey_roadmap : meta.journey_stages,
  );
  const paymentProofs = Array.isArray(row.payment_proofs)
    ? (row.payment_proofs as PaymentProof[])
    : Array.isArray(meta.payment_proofs)
      ? meta.payment_proofs
      : [];

  return {
    portalUid,
    clientPhones,
    referralCode,
    referralCreatedAt,
    referralSnapshots,
    journeyStages,
    paymentProofs,
    visibleNotes,
  };
}

/**
 * Attaches `portal_uid` and `client_phones` cleanly into `dashboard_notes`
 * (and top-level fields if DB columns exist) without losing any visible notes.
 */
export function packPortalNotes(
  visibleNotes: Array<{ title?: string; body: string; tone?: "info" | "warning" }>,
  meta: PortalMeta,
): NoteItem[] {
  const cleaned = visibleNotes.filter((n) => n.title !== META_MARKER);
  return [
    ...cleaned,
    {
      title: META_MARKER,
      body: JSON.stringify({
        portal_uid: meta.portal_uid || undefined,
        client_phones: (meta.client_phones || []).filter(Boolean),
        referral_code: meta.referral_code || undefined,
        referral_created_at: meta.referral_created_at || undefined,
        referral_snapshots: meta.referral_snapshots,
        journey_stages: meta.journey_stages,
        payment_proofs: meta.payment_proofs,
      }),
      tone: "info",
    },
  ];
}
