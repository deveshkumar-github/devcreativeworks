export const REFERRAL_STATUSES = [
  "new",
  "contacted",
  "follow_up_required",
  "qualified",
  "proposal_sent",
  "converted",
  "not_interested",
  "rejected",
] as const;

export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const REFERRAL_STATUS_LABEL: Record<string, string> = {
  new: "New",
  submitted: "New",
  contacted: "Contacted",
  follow_up_required: "Follow-up Required",
  qualified: "Qualified",
  in_discussion: "Qualified",
  proposal_sent: "Proposal Sent",
  converted: "Converted",
  project_confirmed: "Converted",
  reward_paid: "Converted",
  not_interested: "Not Interested",
  rejected: "Rejected",
  closed: "Rejected",
};

export const REFERRAL_SERVICES = [
  "Website Development",
  "E-commerce Development",
  "Digital Marketing",
  "Branding & Logo Design",
  "UI/UX Design",
  "AI Integration",
  "Custom Software Development",
  "Other",
] as const;

export const BUSINESS_CATEGORIES = [
  "Startup / SaaS",
  "Retail / Local Shop",
  "E-commerce Brand",
  "Healthcare / Clinic",
  "Education / Coaching",
  "Restaurant / Hospitality",
  "Real Estate / Construction",
  "Temple / Trust / NGO",
  "Manufacturing / B2B",
  "Professional Services",
  "Media / Creators",
  "Other",
] as const;

export const BUDGET_OPTIONS = [
  "Under ₹15,000",
  "₹15,000 – ₹35,000",
  "₹35,000 – ₹75,000",
  "₹75,000 – ₹1,50,000",
  "Above ₹1,50,000",
  "Flexible / Need Consultation",
] as const;

export const CONTACT_METHODS = ["WhatsApp", "Phone Call", "Email", "Google Meet"] as const;

export type ReferralNoteItem = {
  id: string;
  admin_id: string;
  note: string;
  created_at: string;
};

export type ReferralProgressionStage = {
  step: number;
  label: string;
  completed: boolean;
  completed_at?: string;
  reward_label?: string;
  reward_credited?: boolean;
};

export function parseRewardAmount(label?: string): number {
  if (!label) return 0;
  const cleaned = label.replace(/,/g, "");
  const match = cleaned.match(/\d+(?:\.\d+)?/);
  if (!match) return 0;
  const val = Math.floor(Number(match[0]));
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export const DEFAULT_REFERRAL_STAGES: Array<{
  step: number;
  label: string;
  defaultReward?: string;
}> = [
  { step: 1, label: "Form Submitted" },
  { step: 2, label: "Team Contacted" },
  { step: 3, label: "Requirement & Discovery" },
  { step: 4, label: "Proposal Sent" },
  { step: 5, label: "Project Confirmed" },
  { step: 6, label: "Project Delivered" },
];

function defaultCompletedCountForStatus(status: string): number {
  const s = status.toLowerCase();
  if (s === "converted" || s === "rewarded" || s === "completed" || s === "paid") return 6;
  if (s === "proposal_sent") return 4;
  if (s === "qualified" || s === "in_progress") return 3;
  if (s === "contacted" || s === "follow_up_required" || s === "reviewing") return 2;
  return 1;
}

export function normalizeReferralStages(
  rawStages: unknown,
  status: string,
  createdAt: string,
): ReferralProgressionStage[] {
  const fallbackCount = defaultCompletedCountForStatus(status);
  const existing = Array.isArray(rawStages)
    ? (rawStages as Array<Partial<ReferralProgressionStage>>)
    : [];

  return DEFAULT_REFERRAL_STAGES.map((def, idx) => {
    const match = existing.find((s) => Number(s?.step) === def.step) ?? existing[idx];
    const completed = typeof match?.completed === "boolean" ? match.completed : idx < fallbackCount;
    const completed_at = completed
      ? (typeof match?.completed_at === "string" && match.completed_at.trim()) ||
        createdAt ||
        new Date().toISOString()
      : undefined;
    const reward_label =
      typeof match?.reward_label === "string" ? match.reward_label : (def.defaultReward ?? "");
    const label =
      typeof match?.label === "string" && match.label.trim() ? match.label.trim() : def.label;

    return {
      step: def.step,
      label,
      completed,
      ...(completed_at ? { completed_at } : {}),
      reward_label,
      ...(typeof match?.reward_credited === "boolean"
        ? { reward_credited: match.reward_credited }
        : {}),
    };
  });
}

export type ReferralExtendedMeta = {
  enquiry_id?: string;
  referrer_client_id?: string;
  referrer_client_name?: string;
  business_category?: string;
  contact_person?: string;
  mobile_number?: string;
  whatsapp_number?: string;
  city?: string;
  state?: string;
  preferred_contact_method?: string;
  referral_link?: string;
  landing_page_url?: string;
  assigned_to?: string;
  otp_verified?: boolean;
  progression_stages?: ReferralProgressionStage[];
  notes?: ReferralNoteItem[];
  plain_note?: string;
};

export type NormalizedReferral = {
  id: string;
  enquiry_id: string;
  referral_code: string;
  referrer_id: string | null;
  referrer_client_id: string | null;
  referrer_client_name: string;
  business_name: string;
  business_category: string;
  contact_person: string;
  mobile_number: string;
  whatsapp_number: string;
  email: string;
  city: string;
  state: string;
  interested_services: string[];
  requirements: string;
  expected_budget: string;
  preferred_contact_method: string;
  referral_link: string;
  landing_page_url: string;
  status: string;
  assigned_to: string;
  project_value: number;
  reward_amount: number;
  otp_verified: boolean;
  progression_stages: ReferralProgressionStage[];
  notes: ReferralNoteItem[];
  plain_note: string;
  created_at: string;
  updated_at: string;
};

const REF_META_PREFIX = "__DCW_REF_META__:";

export function normalizeReferralStatus(raw: string | null | undefined): ReferralStatus {
  const s = String(raw || "new").toLowerCase();
  if (s === "submitted") return "new";
  if (s === "in_discussion") return "qualified";
  if (s === "project_confirmed" || s === "reward_paid") return "converted";
  if (s === "closed") return "rejected";
  if ((REFERRAL_STATUSES as readonly string[]).includes(s)) return s as ReferralStatus;
  return "new";
}

export function generateEnquiryId(idSeed?: string): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const suffix = idSeed
    ? idSeed
        .replace(/[^a-zA-Z0-9]/g, "")
        .slice(0, 4)
        .toUpperCase()
    : Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ENQ-${ym}-${suffix}`;
}

export function deriveClientReferralCode(row: Record<string, unknown>): string {
  const explicit =
    typeof row.referral_code === "string" && row.referral_code.trim()
      ? row.referral_code.trim().toUpperCase()
      : "";
  if (explicit) return explicit;

  const slugPart = String(row.slug || row.title || "DCW")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(3, "X");
  const idPart = String(row.id || "2026")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4);
  return `DCW${slugPart}${idPart}`;
}

export function packReferralAdminNotes(meta: ReferralExtendedMeta): string {
  return `${REF_META_PREFIX}${JSON.stringify(meta)}`;
}

export function unpackReferralAdminNotes(raw: unknown): ReferralExtendedMeta {
  if (typeof raw !== "string" || !raw.trim()) return {};
  if (raw.startsWith(REF_META_PREFIX)) {
    try {
      return JSON.parse(raw.slice(REF_META_PREFIX.length)) as ReferralExtendedMeta;
    } catch {
      return {};
    }
  }
  return { plain_note: raw };
}

export function normalizeReferralRow(raw: Record<string, unknown>): NormalizedReferral {
  const meta = unpackReferralAdminNotes(raw.admin_notes);
  const id = String(raw.id ?? "");
  const servicesRaw = Array.isArray(raw.interested_services)
    ? (raw.interested_services as string[])
    : Array.isArray(raw.services)
      ? (raw.services as string[])
      : [];

  return {
    id,
    enquiry_id:
      (typeof raw.enquiry_id === "string" && raw.enquiry_id) ||
      meta.enquiry_id ||
      generateEnquiryId(id),
    referral_code: String(raw.referrer_code ?? raw.referral_code ?? ""),
    referrer_id: (raw.referrer_id as string | null) ?? null,
    referrer_client_id:
      (raw.referrer_client_id as string | null) ?? meta.referrer_client_id ?? null,
    referrer_client_name:
      (typeof raw.referrer_client_name === "string" && raw.referrer_client_name) ||
      meta.referrer_client_name ||
      "",
    business_name: String(raw.business_name ?? ""),
    business_category:
      (typeof raw.business_category === "string" && raw.business_category) ||
      meta.business_category ||
      String(raw.industry ?? ""),
    contact_person:
      (typeof raw.contact_person === "string" && raw.contact_person) ||
      meta.contact_person ||
      String(raw.full_name ?? ""),
    mobile_number:
      (typeof raw.mobile_number === "string" && raw.mobile_number) ||
      meta.mobile_number ||
      String(raw.whatsapp ?? ""),
    whatsapp_number:
      (typeof raw.whatsapp_number === "string" && raw.whatsapp_number) ||
      meta.whatsapp_number ||
      String(raw.whatsapp ?? ""),
    email: String(raw.email ?? ""),
    city: (typeof raw.city === "string" && raw.city) || meta.city || "",
    state: (typeof raw.state === "string" && raw.state) || meta.state || "",
    interested_services: servicesRaw,
    requirements: String(raw.requirements ?? ""),
    expected_budget:
      (typeof raw.expected_budget === "string" && raw.expected_budget) || String(raw.budget ?? ""),
    preferred_contact_method:
      (typeof raw.preferred_contact_method === "string" && raw.preferred_contact_method) ||
      meta.preferred_contact_method ||
      "WhatsApp",
    referral_link:
      (typeof raw.referral_link === "string" && raw.referral_link) || meta.referral_link || "",
    landing_page_url:
      (typeof raw.landing_page_url === "string" && raw.landing_page_url) ||
      meta.landing_page_url ||
      String(raw.website ?? ""),
    status: normalizeReferralStatus(raw.status as string),
    assigned_to: (typeof raw.assigned_to === "string" && raw.assigned_to) || meta.assigned_to || "",
    project_value: Number(raw.project_value) || 0,
    reward_amount: Number(raw.reward_amount) || 0,
    otp_verified: Boolean(raw.otp_verified ?? meta.otp_verified ?? false),
    progression_stages: normalizeReferralStages(
      meta.progression_stages,
      normalizeReferralStatus(raw.status as string),
      String(raw.created_at ?? new Date().toISOString()),
    ),
    notes: Array.isArray(meta.notes) ? meta.notes : [],
    plain_note: meta.plain_note ?? "",
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: String(raw.updated_at ?? raw.created_at ?? new Date().toISOString()),
  };
}

export function computeReferralStats(rows: NormalizedReferral[]) {
  const total = rows.length;
  const newCount = rows.filter((r) => r.status === "new").length;
  const contacted = rows.filter((r) => r.status === "contacted").length;
  const followUp = rows.filter((r) => r.status === "follow_up_required").length;
  const qualified = rows.filter((r) =>
    ["qualified", "proposal_sent", "converted"].includes(r.status),
  ).length;
  const converted = rows.filter((r) => r.status === "converted").length;
  const pending = rows.filter((r) =>
    ["new", "contacted", "follow_up_required", "qualified", "proposal_sent"].includes(r.status),
  ).length;
  const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;

  return {
    total,
    newCount,
    contacted,
    followUp,
    qualified,
    converted,
    pending,
    conversionRate,
  };
}

export function buildReferralLink(origin: string, code: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanCode = code.trim().toUpperCase();
  return `${cleanOrigin}/refer/${encodeURIComponent(cleanCode)}?utm_source=referral&utm_medium=direct&utm_campaign=client_referral`;
}
