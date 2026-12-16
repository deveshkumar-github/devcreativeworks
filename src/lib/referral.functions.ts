import { createServerFn } from "@tanstack/react-start";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import {
  extractPortalData,
  normalizePhone,
  packPortalNotes,
  type ReferralEarningsData,
} from "@/lib/portal-meta";
import {
  generateEnquiryId,
  normalizeReferralRow,
  packReferralAdminNotes,
  type NormalizedReferral,
} from "@/lib/referral-meta";

function getOtpSecret(): string {
  try {
    if (typeof process !== "undefined" && process.env.OTP_SECRET) {
      return process.env.OTP_SECRET;
    }
    if (typeof process !== "undefined" && process.env.SUPABASE_PUBLISHABLE_KEY) {
      return `dcw-otp-${process.env.SUPABASE_PUBLISHABLE_KEY.slice(-24)}`;
    }
  } catch {
    /* ignore */
  }
  return "dcw-client-referral-otp-hmac-key-2026";
}

function signPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getOtpSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T>(token: string): T | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = createHmac("sha256", getOtpSecret()).update(encoded).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

function mobileKey(raw: string): string {
  const digits = normalizePhone(raw);
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export type ResolvedReferrer = {
  valid: boolean;
  referralCode: string;
  referrerClientId: string | null;
  referrerClientName: string;
  referrerLogoUrl: string | null;
  createdAt: string;
};

export const resolveReferralCode = createServerFn({ method: "GET" })
  .inputValidator((d: { code: string }) => d)
  .handler(async ({ data }): Promise<ResolvedReferrer> => {
    const cleanCode = (data.code || "").trim().toUpperCase();
    if (!cleanCode) {
      return {
        valid: false,
        referralCode: "",
        referrerClientId: null,
        referrerClientName: "",
        referrerLogoUrl: null,
        createdAt: "",
      };
    }

    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: payments, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (error) throw new Error(error.message);

    for (const p of payments ?? []) {
      if (
        p.slug === "__dcw_site_settings__" ||
        p.slug === "__dcw_discount_codes__" ||
        p.slug === "__dcw_stacking_sections__" ||
        p.slug === "__dcw_clients_directory__"
      )
        continue;
      const rec = p as unknown as Record<string, unknown>;
      const meta = extractPortalData(rec);
      if (meta.referralCode.toUpperCase() === cleanCode) {
        return {
          valid: true,
          referralCode: meta.referralCode,
          referrerClientId: p.id,
          referrerClientName: p.title,
          referrerLogoUrl: p.logo_url,
          createdAt: meta.referralCreatedAt,
        };
      }
    }

    // Also check dedicated referral_codes table if present
    try {
      const { data: codeRow } = await supabase
        .from("referral_codes" as never)
        .select("*")
        .eq("referral_code", cleanCode)
        .eq("is_active", true)
        .maybeSingle();
      if (codeRow) {
        const cr = codeRow as Record<string, unknown>;
        return {
          valid: true,
          referralCode: cleanCode,
          referrerClientId: String(cr.client_id ?? ""),
          referrerClientName: "Verified Client Partner",
          referrerLogoUrl: null,
          createdAt: String(cr.created_at ?? new Date().toISOString()),
        };
      }
    } catch {
      /* optional table may not be migrated yet */
    }

    return {
      valid: false,
      referralCode: cleanCode,
      referrerClientId: null,
      referrerClientName: "",
      referrerLogoUrl: null,
      createdAt: "",
    };
  });

export const sendReferralOtp = createServerFn({ method: "POST" })
  .inputValidator((d: { mobile: string }) => d)
  .handler(async ({ data }) => {
    const mKey = mobileKey(data.mobile || "");
    if (mKey.length < 10) {
      throw new Error("Please enter a valid 10-digit mobile number.");
    }

    const otp = String(randomInt(100000, 999999));
    const otpHash = createHmac("sha256", getOtpSecret()).update(`${mKey}:${otp}`).digest("hex");
    const exp = Date.now() + 10 * 60 * 1000;
    const challengeToken = signPayload({ mobile: mKey, otpHash, exp });

    let webhookUrl: string | undefined;
    try {
      webhookUrl = typeof process !== "undefined" ? process.env.SMS_WEBHOOK_URL : undefined;
    } catch {
      webhookUrl = undefined;
    }

    if (webhookUrl) {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: data.mobile,
          otp,
          message: `Your DCW verification OTP is ${otp}`,
        }),
      });
      return { ok: true, challengeToken, expiresInSeconds: 600, demoOtp: null as string | null };
    }

    // When no external SMS gateway is configured, return the server-generated OTP for instant verification
    return { ok: true, challengeToken, expiresInSeconds: 600, demoOtp: otp };
  });

export const verifyReferralOtp = createServerFn({ method: "POST" })
  .inputValidator((d: { mobile: string; otp: string; challengeToken: string }) => d)
  .handler(async ({ data }) => {
    const mKey = mobileKey(data.mobile || "");
    const otp = (data.otp || "").trim();
    if (mKey.length < 10 || otp.length !== 6) {
      throw new Error("Enter the 6-digit OTP sent to your mobile number.");
    }

    const parsed = verifySignedPayload<{ mobile: string; otpHash: string; exp: number }>(
      data.challengeToken,
    );
    if (!parsed || parsed.exp < Date.now()) {
      throw new Error("OTP expired. Please request a new code.");
    }
    if (parsed.mobile !== mKey) {
      throw new Error("Mobile number changed. Please request a new OTP.");
    }

    const attemptHash = createHmac("sha256", getOtpSecret()).update(`${mKey}:${otp}`).digest("hex");
    const a = Buffer.from(attemptHash);
    const b = Buffer.from(parsed.otpHash);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new Error("Invalid OTP code. Please try again.");
    }

    const verifiedToken = signPayload({
      mobile: mKey,
      verifiedAt: Date.now(),
      exp: Date.now() + 30 * 60 * 1000,
    });

    return { verified: true, verifiedToken };
  });

export type SubmitReferralInput = {
  referralCode: string;
  landingPageUrl: string;
  contactPerson: string;
  businessName?: string;
  email?: string;
  mobileNumber: string;
  whatsappNumber?: string;
  requirements?: string;
  businessCategory?: string;
  city?: string;
  state?: string;
  interestedServices?: string[];
  expectedBudget?: string;
  preferredContactMethod?: string;
  verifiedToken?: string;
};

export const submitClientReferral = createServerFn({ method: "POST" })
  .inputValidator((d: SubmitReferralInput) => d)
  .handler(async ({ data }) => {
    const contactPerson = (data.contactPerson ?? "").trim();
    const businessName = (data.businessName ?? "").trim();
    const email = (data.email ?? "").trim();
    const rawPhone = (data.mobileNumber ?? "").trim();
    const digits = rawPhone.replace(/\D/g, "");
    const formattedPhone = rawPhone.startsWith("+")
      ? rawPhone
      : digits.length === 10
        ? `+91 ${digits}`
        : rawPhone;
    const whatsapp = (data.whatsappNumber ?? "").trim() || formattedPhone;
    const requirements = (data.requirements ?? "").trim();
    const businessCategory = (data.businessCategory ?? "").trim() || "Business Enquiry";

    // 1. Validate required fields (Name & Phone)
    if (!contactPerson) {
      throw new Error("Please enter your name.");
    }
    if (digits.length < 7) {
      throw new Error("Please enter a valid phone number.");
    }
    if (email) {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk) {
        throw new Error("Please enter a valid email address.");
      }
    }

    // 2. Optional OTP verification if provided
    let otpVerified = false;
    if (data.verifiedToken) {
      const mKey = mobileKey(rawPhone);
      const verified = verifySignedPayload<{ mobile: string; exp: number }>(data.verifiedToken);
      if (verified && verified.exp >= Date.now() && verified.mobile === mKey) {
        otpVerified = true;
      }
    }

    // 3. Validate referral code authoritatively on the server
    const resolved = await resolveReferralCode({ data: { code: data.referralCode } });
    if (!resolved.valid) {
      throw new Error("Invalid or inactive referral link.");
    }

    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    // 4. Duplicate guard (if RPC exists on DB)
    try {
      const { data: isDup } = await supabase.rpc(
        "check_referral_duplicate" as never,
        {
          p_mobile: formattedPhone,
          p_email: email,
        } as never,
      );
      if (isDup === true) {
        throw new Error(
          "An enquiry with this phone number or email has already been submitted recently.",
        );
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("already been submitted")) {
        throw err;
      }
      /* skip if optional RPC is not yet installed */
    }

    const enquiryId = generateEnquiryId();
    const packedMeta = packReferralAdminNotes({
      enquiry_id: enquiryId,
      referrer_client_id: resolved.referrerClientId ?? undefined,
      referrer_client_name: resolved.referrerClientName,
      business_category: businessCategory,
      contact_person: contactPerson,
      mobile_number: formattedPhone,
      whatsapp_number: whatsapp,
      city: (data.city ?? "").trim(),
      state: (data.state ?? "").trim(),
      preferred_contact_method: (data.preferredContactMethod ?? "Phone / WhatsApp").trim(),
      referral_link: data.landingPageUrl,
      landing_page_url: data.landingPageUrl,
      otp_verified: otpVerified,
      notes: [],
    });

    // Insert using guaranteed base columns in public.referrals so it works before & after SQL migration
    const { error } = await supabase.from("referrals").insert({
      referrer_code: resolved.referralCode,
      full_name: contactPerson,
      business_name: businessName || contactPerson,
      email: email || null,
      whatsapp,
      website: data.landingPageUrl.slice(0, 250),
      industry: businessCategory,
      services: Array.isArray(data.interestedServices) ? data.interestedServices : [],
      budget: data.expectedBudget?.trim() || null,
      requirements: requirements || "General enquiry via referral link",
      status: "new",
      admin_notes: packedMeta,
    });

    if (error) throw new Error(error.message);

    return {
      ok: true,
      enquiryId,
      referralCode: resolved.referralCode,
      referrerClientName: resolved.referrerClientName,
    };
  });

export const getClientPortalReferrals = createServerFn({ method: "GET" })
  .inputValidator((d: { portalUid: string }) => d)
  .handler(
    async ({
      data,
    }): Promise<{
      referralCode: string;
      referralCreatedAt: string;
      clientId: string;
      clientName: string;
      referrals: NormalizedReferral[];
      earnings: ReferralEarningsData;
      referralPortalUnlocked: boolean;
      referralAccessRequested: boolean;
      needsMigration: boolean;
    }> => {
      const { getPublicDb } = await import("@/lib/public-db.server");
      const supabase = getPublicDb();

      const { data: payments, error: pe } = await supabase
        .from("payments")
        .select("*")
        .eq("status", "active");
      if (pe) throw new Error(pe.message);

      const match = (payments ?? []).find((r) => {
        const meta = extractPortalData(r as unknown as Record<string, unknown>);
        return (
          meta.portalUid === data.portalUid || r.id === data.portalUid || r.slug === data.portalUid
        );
      });

      if (!match) {
        throw new Error("Client portal not found.");
      }

      const meta = extractPortalData(match as unknown as Record<string, unknown>);

      // Fetch ONLY referrals belonging to this client via SECURITY DEFINER RPC
      const { data: rpcRows, error: re } = await supabase.rpc(
        "client_portal_referrals" as never,
        {
          p_portal_uid: meta.portalUid,
          p_referral_code: meta.referralCode,
        } as never,
      );

      if (re) {
        const fallbackRows: NormalizedReferral[] = meta.referralSnapshots.map((s) =>
          normalizeReferralRow({
            ...s,
            referrer_code: s.referral_code,
            full_name: s.contact_person,
            services: s.interested_services,
            reward_amount: s.reward_amount ?? 0,
            project_value: s.project_value ?? 0,
            mobile_number: s.mobile_number ?? "",
            email: s.email ?? "",
            requirements: s.requirements ?? "",
            admin_notes: s.admin_notes,
          }),
        );
        return {
          referralCode: meta.referralCode,
          referralCreatedAt: meta.referralCreatedAt,
          clientId: match.id,
          clientName: match.title,
          referrals: fallbackRows,
          earnings: meta.referralEarnings,
          referralPortalUnlocked: meta.referralPortalUnlocked,
          referralAccessRequested: meta.referralAccessRequested,
          needsMigration: false,
        };
      }

      const list = Array.isArray(rpcRows) ? (rpcRows as Record<string, unknown>[]) : [];
      return {
        referralCode: meta.referralCode,
        referralCreatedAt: meta.referralCreatedAt,
        clientId: match.id,
        clientName: match.title,
        referrals: list.map(normalizeReferralRow),
        earnings: meta.referralEarnings,
        referralPortalUnlocked: meta.referralPortalUnlocked,
        referralAccessRequested: meta.referralAccessRequested,
        needsMigration: false,
      };
    },
  );

export const requestReferralPortalAccess = createServerFn({ method: "POST" })
  .inputValidator((d: { portalUid: string }) => d)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: payments, error: pe } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (pe || !payments) {
      return { ok: false, error: pe?.message ?? "Portal not found" };
    }

    const match = payments.find((p) => {
      const m = extractPortalData(p as Record<string, unknown>);
      return m.portalUid === data.portalUid;
    });
    if (!match) {
      return { ok: false, error: "Portal not found" };
    }

    const meta = extractPortalData(match as Record<string, unknown>);
    const updatedNotes = packPortalNotes(meta.visibleNotes, {
      portal_uid: meta.portalUid,
      invite_code: meta.inviteCode,
      client_phones: meta.clientPhones,
      referral_code: meta.referralCode,
      referral_created_at: meta.referralCreatedAt,
      referral_snapshots: meta.referralSnapshots,
      referral_earnings: meta.referralEarnings,
      referral_portal_unlocked: meta.referralPortalUnlocked,
      referral_access_requested: true,
      referral_access_requested_at: new Date().toISOString(),
      journey_stages: meta.journeyStages,
      payment_proofs: meta.paymentProofs,
      proofs_reset_at: meta.proofsResetAt ?? undefined,
      welcome_new_mode: meta.welcomeNewMode,
      upi_qr_url: meta.upiQrUrl || undefined,
    });

    const { error: ue } = await supabase
      .from("payments")
      .update({ dashboard_notes: updatedNotes as never })
      .eq("id", match.id);
    if (ue) {
      return { ok: false, error: ue.message };
    }
    return { ok: true };
  });
