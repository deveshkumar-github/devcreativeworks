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
  project_value?: number;
  reward_amount?: number;
  mobile_number?: string;
  email?: string;
  requirements?: string;
  admin_notes?: string;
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

export type ReferralPayoutStatement = {
  id: string;
  payout_id: string;
  earnings: number;
  tds_deducted: number;
  net_earnings: number;
  payout_date: string;
  status: "Processed" | "Pending" | "Processing";
  invoice_url?: string;
};

export type WithdrawalMethod = "UPI" | "BANK_TRANSFER";

export type WithdrawalStatus = "PENDING" | "APPROVED" | "PROCESSING" | "PAID" | "REJECTED";

export type WithdrawalAuditEntry = {
  action: string;
  actor: string;
  timestamp: string;
  note?: string;
};

export type WithdrawalRequest = {
  id: string;
  request_id: string;
  user_id: string;
  user_name: string;
  mobile_number: string;
  amount: number;
  payment_method: WithdrawalMethod;
  masked_destination: string;
  encrypted_details: string;
  status: WithdrawalStatus;
  utr_number?: string;
  payment_screenshot_url?: string;
  rejection_reason?: string;
  user_notification?: string;
  reserved: boolean;
  deducted: boolean;
  released: boolean;
  requested_at: string;
  paid_at?: string;
  rejected_at?: string;
  updated_at: string;
  audit_logs: WithdrawalAuditEntry[];
};

export type ReferralEarningsData = {
  redeemable_amount: number;
  total_earned_override?: number;
  statements: ReferralPayoutStatement[];
  withdrawals?: WithdrawalRequest[];
};

export type PortalMeta = {
  portal_uid?: string;
  invite_code?: string;
  client_phones?: string[];
  referral_code?: string;
  referral_created_at?: string;
  referral_snapshots?: ClientReferralSnapshot[];
  referral_earnings?: ReferralEarningsData;
  referral_portal_unlocked?: boolean;
  referral_access_requested?: boolean;
  referral_access_requested_at?: string;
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

/** Generate a standard UUID v4 portal UID (e.g., "cd5b6222-87a8-4a88-a42c-3cf401078d4c"). */
export function generatePortalUid(_seed?: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().toLowerCase();
  }

  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  // Set RFC 4122 version (4) and variant (10xx) bits
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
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
  referralEarnings: ReferralEarningsData;
  referralPortalUnlocked: boolean;
  referralAccessRequested: boolean;
  referralAccessRequestedAt: string | null;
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

  const unifiedCode =
    (typeof row.invite_code === "string" && row.invite_code.trim().toUpperCase()) ||
    (typeof meta.invite_code === "string" && meta.invite_code.trim().toUpperCase()) ||
    (typeof row.referral_code === "string" && row.referral_code.trim().toUpperCase()) ||
    (typeof meta.referral_code === "string" && meta.referral_code.trim().toUpperCase()) ||
    deriveInviteCode(row);

  const inviteCode = unifiedCode;
  const referralCode = unifiedCode;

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
  const referralPortalUnlocked = Boolean(meta.referral_portal_unlocked);
  const referralAccessRequested = Boolean(meta.referral_access_requested);
  const referralAccessRequestedAt =
    typeof meta.referral_access_requested_at === "string" &&
    meta.referral_access_requested_at.trim()
      ? meta.referral_access_requested_at.trim()
      : null;
  const upiQrUrl = typeof meta.upi_qr_url === "string" ? meta.upi_qr_url.trim() : "";
  const rawEarnings = meta.referral_earnings;
  const referralEarnings: ReferralEarningsData = {
    redeemable_amount: Number(rawEarnings?.redeemable_amount) || 0,
    ...(typeof rawEarnings?.total_earned_override === "number"
      ? { total_earned_override: rawEarnings.total_earned_override }
      : {}),
    statements: Array.isArray(rawEarnings?.statements) ? rawEarnings.statements : [],
    withdrawals: Array.isArray(rawEarnings?.withdrawals) ? rawEarnings.withdrawals : [],
  };

  return {
    portalUid,
    inviteCode,
    clientPhones,
    referralCode,
    referralCreatedAt,
    referralSnapshots,
    referralEarnings,
    referralPortalUnlocked,
    referralAccessRequested,
    referralAccessRequestedAt,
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
        referral_earnings: meta.referral_earnings,
        referral_portal_unlocked: Boolean(meta.referral_portal_unlocked),
        ...(meta.referral_access_requested ? { referral_access_requested: true } : {}),
        ...(meta.referral_access_requested_at
          ? { referral_access_requested_at: meta.referral_access_requested_at }
          : {}),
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
