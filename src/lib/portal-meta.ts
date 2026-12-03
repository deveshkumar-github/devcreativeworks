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
  invite_code?: string;
  client_phones?: string[];
  referral_code?: string;
  referral_created_at?: string;
  referral_snapshots?: ClientReferralSnapshot[];
  journey_stages?: JourneyStage[];
  payment_proofs?: PaymentProof[];
  proofs_reset_at?: string;
  welcome_new_mode?: boolean;
  upi_qr_url?: string;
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

const UID_UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const UID_LOWER = "abcdefghijklmnopqrstuvwxyz";
const UID_DIGITS = "0123456789";
const UID_ALL = UID_UPPER + UID_LOWER + UID_DIGITS;

function randomIndex(max: number): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }
  return Math.floor(Math.random() * max);
}

/** Generate a long (~56 char), unguessable portal UID containing only mixed letters (A-Z, a-z), numbers (0-9), and hyphens (-). */
export function generatePortalUid(seed?: string): string {
  const cleanSeed = (seed || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 8);

  // Guarantee mixed uppercase, lowercase, and digits
  const chars: string[] = [
    UID_UPPER[randomIndex(UID_UPPER.length)],
    UID_UPPER[randomIndex(UID_UPPER.length)],
    UID_LOWER[randomIndex(UID_LOWER.length)],
    UID_LOWER[randomIndex(UID_LOWER.length)],
    UID_DIGITS[randomIndex(UID_DIGITS.length)],
    UID_DIGITS[randomIndex(UID_DIGITS.length)],
  ];

  const targetCharLength = 42;
  while (chars.length < targetCharLength) {
    chars.push(UID_ALL[randomIndex(UID_ALL.length)]);
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  // Group into readable 7-character hyphenated segments
  const body =
    chars
      .join("")
      .match(/.{1,7}/g)
      ?.join("-") || chars.join("");
  return cleanSeed ? `${cleanSeed}-${body}` : `DCW-${body}`;
}

const INVITE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Generate a 4-letter uppercase automatic invite code (e.g., "ERXY"). */
export function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 4; i += 1) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
  }
  return code;
}

/** Deterministic 4-letter fallback invite code for existing portals that do not have one saved yet. */
export function deriveInviteCode(row: Record<string, unknown>): string {
  const seed = String(row.id || row.slug || row.title || "dcw");
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let code = "";
  let state = hash >>> 0;
  for (let i = 0; i < 4; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    code += INVITE_ALPHABET[state % INVITE_ALPHABET.length];
  }
  return code;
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
  inviteCode: string;
  clientPhones: string[];
  referralCode: string;
  referralCreatedAt: string;
  referralSnapshots: ClientReferralSnapshot[];
  journeyStages: JourneyStage[];
  paymentProofs: PaymentProof[];
  proofsResetAt: string | null;
  welcomeNewMode: boolean;
  upiQrUrl: string;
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

  const inviteCode =
    (typeof row.invite_code === "string" && row.invite_code.trim().toUpperCase()) ||
    (typeof meta.invite_code === "string" && meta.invite_code.trim().toUpperCase()) ||
    deriveInviteCode(row);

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
  const proofsResetAt =
    typeof meta.proofs_reset_at === "string" && meta.proofs_reset_at.trim()
      ? meta.proofs_reset_at
      : null;
  const welcomeNewMode = Boolean(row.welcome_new_mode ?? meta.welcome_new_mode);
  const upiQrUrl = typeof meta.upi_qr_url === "string" ? meta.upi_qr_url.trim() : "";

  return {
    portalUid,
    inviteCode,
    clientPhones,
    referralCode,
    referralCreatedAt,
    referralSnapshots,
    journeyStages,
    paymentProofs,
    proofsResetAt,
    welcomeNewMode,
    upiQrUrl,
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
        invite_code: meta.invite_code || undefined,
        client_phones: (meta.client_phones || []).filter(Boolean),
        referral_code: meta.referral_code || undefined,
        referral_created_at: meta.referral_created_at || undefined,
        referral_snapshots: meta.referral_snapshots,
        journey_stages: meta.journey_stages,
        payment_proofs: meta.payment_proofs,
        proofs_reset_at: meta.proofs_reset_at || undefined,
        welcome_new_mode: meta.welcome_new_mode ?? false,
        upi_qr_url: meta.upi_qr_url || undefined,
      }),
      tone: "info",
    },
  ];
}
