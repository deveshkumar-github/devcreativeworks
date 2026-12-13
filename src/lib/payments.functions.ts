import { createServerFn } from "@tanstack/react-start";
import type { Database } from "@/integrations/supabase/types";
import type { JourneyStage } from "@/lib/journey-meta";
import {
  extractPortalData,
  normalizePhone,
  phoneMatches,
  type PaymentProof,
} from "@/lib/portal-meta";

type PaymentRow = Database["public"]["Tables"]["payments"]["Row"];
type SessionRow = Database["public"]["Tables"]["sessions"]["Row"];

function redactProofForClient(p: PaymentProof): PaymentProof {
  return { ...p, screenshot_url: "" };
}

function redactProofsForClient(list: PaymentProof[]): PaymentProof[] {
  return list.map(redactProofForClient);
}

export type ClientPortalData = Omit<PaymentRow, "dashboard_notes"> & {
  portal_uid: string;
  referral_code: string;
  referral_created_at: string;
  journey_stages: JourneyStage[];
  payment_proofs: PaymentProof[];
  proofs_reset_at: string | null;
  welcome_new_mode: boolean;
  upi_qr_url: string;
  dashboard_notes: Array<{ title?: string; body: string; tone?: "info" | "warning" }>;
  sessions: SessionRow[];
};

async function attachSessions(row: PaymentRow): Promise<ClientPortalData> {
  const { getPublicDb } = await import("@/lib/public-db.server");
  const supabase = getPublicDb();
  const { data: sessions, error: se } = await supabase
    .from("sessions")
    .select("*")
    .eq("payment_id", row.id)
    .order("scheduled_at", { ascending: true });
  if (se) throw new Error(se.message);

  const {
    portalUid,
    referralCode,
    referralCreatedAt,
    journeyStages,
    paymentProofs,
    proofsResetAt,
    welcomeNewMode,
    upiQrUrl,
    visibleNotes,
  } = extractPortalData(row as unknown as Record<string, unknown>);
  return {
    ...row,
    portal_uid: portalUid,
    referral_code: referralCode,
    referral_created_at: referralCreatedAt,
    journey_stages: journeyStages,
    payment_proofs: redactProofsForClient(paymentProofs),
    proofs_reset_at: proofsResetAt,
    welcome_new_mode: welcomeNewMode,
    upi_qr_url: upiQrUrl,
    dashboard_notes: visibleNotes,
    sessions: sessions ?? [],
  };
}

export const getPaymentBySlug = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => d)
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: row, error } = await supabase
      .from("payments")
      .select("*")
      .eq("slug", data.slug)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (
      !row ||
      row.slug === "__dcw_site_settings__" ||
      row.slug === "__dcw_discount_codes__" ||
      row.slug === "__dcw_stacking_sections__" ||
      row.slug === "__dcw_clients_directory__"
    ) {
      return null;
    }
    return attachSessions(row);
  });

export const getPaymentByUid = createServerFn({ method: "GET" })
  .inputValidator((d: { uid: string }) => d)
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (error) throw new Error(error.message);
    const target = data.uid.trim();
    const match = (rows ?? []).find((r) => {
      if (
        r.slug === "__dcw_site_settings__" ||
        r.slug === "__dcw_discount_codes__" ||
        r.slug === "__dcw_stacking_sections__" ||
        r.slug === "__dcw_clients_directory__"
      )
        return false;
      const { portalUid } = extractPortalData(r as unknown as Record<string, unknown>);
      return portalUid === target || r.id === target || r.slug === target;
    });
    if (!match) return null;
    return attachSessions(match);
  });

export const clientPortalLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; inviteCode: string; acceptedTerms?: boolean }) => d)
  .handler(async ({ data }) => {
    const cleanPhone = normalizePhone(data.phone || "");
    const cleanInvite = (data.inviteCode || "").trim().toUpperCase();
    if (!data.acceptedTerms || cleanPhone.length < 7 || cleanInvite.length < 4) {
      return {
        authorized: false as const,
        portals: [] as Array<{ uid: string; title: string; logo_url: string | null; slug: string }>,
      };
    }

    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const matched = (rows ?? []).filter((r) => {
      if (
        r.slug === "__dcw_site_settings__" ||
        r.slug === "__dcw_discount_codes__" ||
        r.slug === "__dcw_stacking_sections__" ||
        r.slug === "__dcw_clients_directory__"
      )
        return false;
      const { clientPhones, inviteCode, referralCode } = extractPortalData(
        r as unknown as Record<string, unknown>,
      );
      const phoneOk = clientPhones.some((p) => phoneMatches(cleanPhone, p));
      const inviteOk =
        inviteCode.trim().toUpperCase() === cleanInvite ||
        referralCode.trim().toUpperCase() === cleanInvite;
      return phoneOk && inviteOk;
    });

    if (matched.length === 0) {
      return { authorized: false as const, portals: [] };
    }

    return {
      authorized: true as const,
      portals: matched.map((r) => {
        const { portalUid } = extractPortalData(r as unknown as Record<string, unknown>);
        return {
          uid: portalUid,
          title: r.title,
          logo_url: r.logo_url,
          slug: r.slug,
        };
      }),
    };
  });

export const getClientPaymentProofs = createServerFn({ method: "GET" })
  .inputValidator((d: { portalUid: string }) => d)
  .handler(async ({ data }): Promise<{ proofs: PaymentProof[]; resetAt: string | null }> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (error) throw new Error(error.message);

    const target = data.portalUid.trim();
    const match = (rows ?? []).find((r) => {
      const meta = extractPortalData(r as unknown as Record<string, unknown>);
      return meta.portalUid === target || r.id === target || r.slug === target;
    });
    if (!match) return { proofs: [], resetAt: null };
    const extracted = extractPortalData(match as unknown as Record<string, unknown>);
    return {
      proofs: redactProofsForClient(extracted.paymentProofs),
      resetAt: extracted.proofsResetAt,
    };
  });

export const submitClientPaymentProof = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      portalUid: string;
      installmentId?: string | null;
      installmentLabel: string;
      amount: number;
      screenshotUrl: string;
      utrRef?: string;
      note?: string;
    }) => d,
  )
  .handler(async ({ data }) => {
    if (!data.screenshotUrl.trim()) {
      throw new Error("Please upload a payment screenshot.");
    }
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: rows, error: pe } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (pe) throw new Error(pe.message);

    const match = (rows ?? []).find((r) => {
      const meta = extractPortalData(r as unknown as Record<string, unknown>);
      return (
        meta.portalUid === data.portalUid || r.id === data.portalUid || r.slug === data.portalUid
      );
    });
    if (!match) throw new Error("Client portal not found.");

    const meta = extractPortalData(match as unknown as Record<string, unknown>);
    const proof: PaymentProof = {
      id: `prf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      installment_id: data.installmentId ?? null,
      installment_label: data.installmentLabel.trim() || "Payment Transfer",
      amount: Number(data.amount) || 0,
      screenshot_url: data.screenshotUrl.trim(),
      utr_ref: data.utrRef?.trim() || "",
      note: data.note?.trim() || "",
      status: "pending",
      admin_note: "",
      submitted_at: new Date().toISOString(),
      verified_at: null,
    };

    const { data: rpcProofs, error: rpcErr } = await supabase.rpc(
      "client_submit_payment_proof" as never,
      {
        p_portal_uid: meta.portalUid,
        p_proof: proof,
      } as never,
    );

    if (!rpcErr && Array.isArray(rpcProofs)) {
      return {
        ok: true,
        proof: redactProofForClient(proof),
        proofs: redactProofsForClient(rpcProofs as PaymentProof[]),
        savedViaFallback: false,
      };
    }

    // Fallback: record structured notification in contacts so admin always receives it
    await supabase.from("contacts").insert({
      name: `${match.title} · Payment Proof`,
      business_name: match.title,
      project_details: `__dcw_payment_proof__${JSON.stringify({
        portal_uid: meta.portalUid,
        payment_id: match.id,
        proof,
      })}`,
      status: "new",
    });

    return {
      ok: true,
      proof: redactProofForClient(proof),
      proofs: redactProofsForClient([proof, ...meta.paymentProofs]),
      savedViaFallback: true,
    };
  });
