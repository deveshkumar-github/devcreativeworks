import { createServerFn } from "@tanstack/react-start";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import {
  extractPortalData,
  packPortalNotes,
  type ReferralEarningsData,
  type WithdrawalMethod,
  type WithdrawalRequest,
  type WithdrawalStatus,
} from "@/lib/portal-meta";

const WITHDRAWAL_FALLBACK_PREFIX = "__dcw_withdrawal_req__:";

function getEncryptionKey(): Buffer {
  const raw =
    (typeof process !== "undefined" &&
      (process.env.WALLET_SECRET || process.env.OTP_SECRET || process.env.ADMIN_KEY)) ||
    "dcw-referral-wallet-aes-key-2026";
  return createHash("sha256").update(raw).digest();
}

function encryptPaymentDetails(payload: Record<string, string>): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

function decryptPaymentDetails(token: string): Record<string, string> {
  if (!token || !token.includes(".")) return {};
  try {
    const [ivB64, tagB64, dataB64] = token.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return {};
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(),
      Buffer.from(ivB64, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString("utf8")) as Record<string, string>;
  } catch {
    return {};
  }
}

export function maskUpiId(upiId: string): string {
  const clean = upiId.trim();
  const [user, handle] = clean.split("@");
  if (!user || !handle) return "••••";
  const prefix = user.slice(0, Math.min(2, user.length));
  return `${prefix}****@${handle}`;
}

export function maskBankAccount(accountNumber: string, ifscCode: string): string {
  const digits = accountNumber.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const masked = `${"•".repeat(Math.max(4, digits.length - 4))}${last4}`;
  return `${masked} · ${ifscCode.trim().toUpperCase()}`;
}

function generateRequestId(): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `WDR-${ym}-${rand}`;
}

export type SanitizedWithdrawal = Omit<WithdrawalRequest, "encrypted_details">;

export type WalletSummary = {
  totalReferralEarnings: number;
  availableBalance: number;
  pendingWithdrawal: number;
  totalWithdrawn: number;
  hasActiveRequest: boolean;
  minimumWithdrawal: number;
};

export function computeWalletSummary(earnings: ReferralEarningsData): WalletSummary {
  const withdrawals = Array.isArray(earnings.withdrawals) ? earnings.withdrawals : [];
  const statements = Array.isArray(earnings.statements) ? earnings.statements : [];

  const availableBalance = Math.max(0, Number(earnings.redeemable_amount) || 0);
  const pendingWithdrawal = withdrawals
    .filter((w) => ["PENDING", "APPROVED", "PROCESSING"].includes(w.status))
    .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

  const paidWithdrawals = withdrawals.filter((w) => w.status === "PAID");
  const paidWithdrawalIds = new Set(paidWithdrawals.map((w) => w.request_id));
  const manualPaidStatements = statements.filter(
    (s) => s.status === "Processed" && !paidWithdrawalIds.has(s.payout_id),
  );

  const totalWithdrawn =
    paidWithdrawals.reduce((sum, w) => sum + (Number(w.amount) || 0), 0) +
    manualPaidStatements.reduce((sum, s) => sum + (Number(s.earnings) || 0), 0);

  const totalReferralEarnings =
    typeof earnings.total_earned_override === "number"
      ? earnings.total_earned_override
      : availableBalance + pendingWithdrawal + totalWithdrawn;

  return {
    totalReferralEarnings,
    availableBalance,
    pendingWithdrawal,
    totalWithdrawn,
    hasActiveRequest: withdrawals.some((w) =>
      ["PENDING", "APPROVED", "PROCESSING"].includes(w.status),
    ),
    minimumWithdrawal: 100,
  };
}

function sanitizeWithdrawals(list: WithdrawalRequest[]): SanitizedWithdrawal[] {
  return [...list]
    .sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime())
    .map(({ encrypted_details: _enc, ...rest }) => rest);
}

function cleanAdminErr(msg: string): string {
  return msg.includes("Invalid admin password") ? "Invalid admin password" : msg;
}

export const getClientWalletData = createServerFn({ method: "GET" })
  .inputValidator((d: { portalUid: string }) => d)
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: rows, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (error) throw new Error(error.message);

    const match = (rows ?? []).find((r) => {
      const meta = extractPortalData(r as unknown as Record<string, unknown>);
      return (
        meta.portalUid === data.portalUid || r.id === data.portalUid || r.slug === data.portalUid
      );
    });
    if (!match) throw new Error("Client portal not found.");

    const meta = extractPortalData(match as unknown as Record<string, unknown>);
    const wallet = computeWalletSummary(meta.referralEarnings);

    return {
      portalUid: meta.portalUid,
      clientName: match.title,
      referralCode: meta.referralCode,
      registeredMobile: meta.clientPhones[0] ?? "",
      wallet,
      withdrawals: sanitizeWithdrawals(meta.referralEarnings.withdrawals ?? []),
      statements: meta.referralEarnings.statements ?? [],
    };
  });

export type SubmitWithdrawalInput = {
  portalUid: string;
  amount: number;
  paymentMethod: WithdrawalMethod;
  confirmed: boolean;
  upiDetails?: {
    fullName: string;
    mobileNumber: string;
    upiId: string;
  };
  bankDetails?: {
    accountHolderName: string;
    accountNumber: string;
    confirmAccountNumber: string;
    ifscCode: string;
    bankName: string;
  };
};

export const submitWithdrawalRequest = createServerFn({ method: "POST" })
  .inputValidator((d: SubmitWithdrawalInput) => d)
  .handler(async ({ data }) => {
    if (!data.confirmed) {
      throw new Error("Please confirm that the payment details provided are correct.");
    }

    const amount = Math.floor(Number(data.amount) || 0);
    if (!Number.isFinite(amount) || amount < 100) {
      throw new Error("Minimum withdrawal amount is ₹100.");
    }

    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: rows, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (error) throw new Error(error.message);

    const match = (rows ?? []).find((r) => {
      const meta = extractPortalData(r as unknown as Record<string, unknown>);
      return (
        meta.portalUid === data.portalUid || r.id === data.portalUid || r.slug === data.portalUid
      );
    });
    if (!match) throw new Error("Client portal not found.");

    const meta = extractPortalData(match as unknown as Record<string, unknown>);
    const summary = computeWalletSummary(meta.referralEarnings);

    if (summary.hasActiveRequest) {
      throw new Error("You already have an active withdrawal request in progress.");
    }
    if (amount > summary.availableBalance) {
      throw new Error(
        `Requested amount exceeds available balance (₹${summary.availableBalance.toLocaleString("en-IN")}).`,
      );
    }

    let userName = match.title;
    let mobileNumber = meta.clientPhones[0] ?? "";
    let maskedDestination = "";
    let encryptedDetails = "";

    if (data.paymentMethod !== "UPI") {
      throw new Error("Only UPI payouts are accepted.");
    }

    if (data.paymentMethod === "UPI") {
      const fullName = (data.upiDetails?.fullName ?? "").trim();
      const mobile = (data.upiDetails?.mobileNumber ?? mobileNumber).trim();
      const upiId = (data.upiDetails?.upiId ?? "").trim();

      if (!fullName) throw new Error("Full name is required for UPI payout.");
      if (mobile.replace(/\D/g, "").length < 7) {
        throw new Error("Valid registered mobile number is required.");
      }
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId)) {
        throw new Error("Please enter a valid UPI ID (e.g. name@bank).");
      }

      userName = fullName;
      mobileNumber = mobile;
      maskedDestination = maskUpiId(upiId);
      encryptedDetails = encryptPaymentDetails({
        method: "UPI",
        full_name: fullName,
        mobile_number: mobile,
        upi_id: upiId,
      });
    } else if (data.paymentMethod === "BANK_TRANSFER") {
      const holder = (data.bankDetails?.accountHolderName ?? "").trim();
      const acct = (data.bankDetails?.accountNumber ?? "").replace(/\s+/g, "");
      const confirmAcct = (data.bankDetails?.confirmAccountNumber ?? "").replace(/\s+/g, "");
      const ifsc = (data.bankDetails?.ifscCode ?? "").trim().toUpperCase();
      const bankName = (data.bankDetails?.bankName ?? "").trim();

      if (!holder) throw new Error("Account holder name is required.");
      if (!/^\d{9,18}$/.test(acct)) {
        throw new Error("Please enter a valid bank account number (9-18 digits).");
      }
      if (acct !== confirmAcct) {
        throw new Error("Account number and confirm account number do not match.");
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        throw new Error("Please enter a valid 11-character IFSC code (e.g. HDFC0001234).");
      }
      if (!bankName) throw new Error("Bank name is required.");

      userName = holder;
      maskedDestination = maskBankAccount(acct, ifsc);
      encryptedDetails = encryptPaymentDetails({
        method: "BANK_TRANSFER",
        account_holder_name: holder,
        account_number: acct,
        ifsc_code: ifsc,
        bank_name: bankName,
        mobile_number: mobileNumber,
      });
    } else {
      throw new Error("Unsupported payment method.");
    }

    const now = new Date().toISOString();
    const request: WithdrawalRequest = {
      id: crypto.randomUUID(),
      request_id: generateRequestId(),
      user_id: meta.portalUid,
      user_name: userName,
      mobile_number: mobileNumber,
      amount,
      payment_method: data.paymentMethod,
      masked_destination: maskedDestination,
      encrypted_details: encryptedDetails,
      status: "PENDING",
      reserved: true,
      deducted: false,
      released: false,
      requested_at: now,
      updated_at: now,
      audit_logs: [
        {
          action: "REQUEST_CREATED",
          actor: userName,
          timestamp: now,
          note: `Requested ₹${amount.toLocaleString("en-IN")} via ${data.paymentMethod}`,
        },
      ],
    };

    const { error: rpcErr } = await supabase.rpc(
      "client_submit_withdrawal_request" as never,
      {
        p_portal_uid: meta.portalUid,
        p_request: request,
      } as never,
    );

    if (!rpcErr) {
      const { encrypted_details: _omit, ...sanitized } = request;
      return {
        ok: true,
        request: sanitized,
        savedViaFallback: false,
      };
    }

    // Fallback if atomic RPC migration hasn't been applied yet:
    // record encrypted withdrawal request in contacts for admin ingestion
    const { error: contactErr } = await supabase.from("contacts").insert({
      name: `${match.title} · Withdrawal ${request.request_id}`,
      business_name: match.title,
      phone: mobileNumber || null,
      project_details: `${WITHDRAWAL_FALLBACK_PREFIX}${JSON.stringify({
        portal_id: match.id,
        portal_uid: meta.portalUid,
        request,
      })}`,
      status: "new",
    });

    if (contactErr) throw new Error(contactErr.message);

    const { encrypted_details: _omit, ...sanitized } = request;
    return {
      ok: true,
      request: sanitized,
      savedViaFallback: true,
    };
  });

export type AdminWithdrawalRow = SanitizedWithdrawal & {
  portal_id: string;
  portal_title: string;
  portal_uid: string;
  fallback_contact_id?: string;
};

export const adminListWithdrawals = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }): Promise<AdminWithdrawalRow[]> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const [{ data: paymentRows, error: pe }, { data: contactRows, error: ce }] = await Promise.all([
      supabase.rpc("admin_list", {
        p_password: data.password,
        p_table: "payments",
        p_order: "created_at",
        p_asc: false,
      }),
      supabase.rpc("admin_list", {
        p_password: data.password,
        p_table: "contacts",
        p_order: "created_at",
        p_asc: false,
      }),
    ]);
    if (pe) throw new Error(cleanAdminErr(pe.message));
    if (ce) throw new Error(cleanAdminErr(ce.message));

    const results: AdminWithdrawalRow[] = [];
    const seenIds = new Set<string>();

    for (const raw of (paymentRows ?? []) as Array<Record<string, unknown>>) {
      const slug = String(raw.slug ?? "");
      if (slug.startsWith("__dcw_")) continue;
      const meta = extractPortalData(raw);
      for (const w of meta.referralEarnings.withdrawals ?? []) {
        seenIds.add(w.id);
        const { encrypted_details: _enc, ...rest } = w;
        results.push({
          ...rest,
          portal_id: String(raw.id),
          portal_title: String(raw.title ?? "Client Portal"),
          portal_uid: meta.portalUid,
        });
      }
    }

    // Also include any pending fallback withdrawal requests in contacts
    for (const c of (contactRows ?? []) as Array<Record<string, unknown>>) {
      const details = String(c.project_details ?? "");
      if (!details.startsWith(WITHDRAWAL_FALLBACK_PREFIX)) continue;
      try {
        const parsed = JSON.parse(details.slice(WITHDRAWAL_FALLBACK_PREFIX.length)) as {
          portal_id: string;
          portal_uid: string;
          request: WithdrawalRequest;
        };
        if (!parsed?.request?.id || seenIds.has(parsed.request.id)) continue;
        const { encrypted_details: _enc, ...rest } = parsed.request;
        results.push({
          ...rest,
          portal_id: parsed.portal_id,
          portal_title: String(c.business_name ?? "Client Portal"),
          portal_uid: parsed.portal_uid,
          fallback_contact_id: String(c.id),
        });
      } catch {
        /* ignore malformed fallback */
      }
    }

    return results.sort(
      (a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime(),
    );
  });

export const adminGetWithdrawalDetail = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { password: string; portalId: string; requestId: string; fallbackContactId?: string }) => d,
  )
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: paymentRows, error: pe } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_order: "created_at",
      p_asc: false,
    });
    if (pe) throw new Error(cleanAdminErr(pe.message));

    const portalRow = ((paymentRows ?? []) as Array<Record<string, unknown>>).find(
      (p) => String(p.id) === data.portalId,
    );
    let target: WithdrawalRequest | undefined;

    if (portalRow) {
      const meta = extractPortalData(portalRow);
      target = (meta.referralEarnings.withdrawals ?? []).find(
        (w) => w.id === data.requestId || w.request_id === data.requestId,
      );
    }

    if (!target && data.fallbackContactId) {
      const { data: contactRows, error: ce } = await supabase.rpc("admin_list", {
        p_password: data.password,
        p_table: "contacts",
        p_order: "created_at",
        p_asc: false,
      });
      if (ce) throw new Error(cleanAdminErr(ce.message));
      const cRow = ((contactRows ?? []) as Array<Record<string, unknown>>).find(
        (c) => String(c.id) === data.fallbackContactId,
      );
      const details = String(cRow?.project_details ?? "");
      if (details.startsWith(WITHDRAWAL_FALLBACK_PREFIX)) {
        const parsed = JSON.parse(details.slice(WITHDRAWAL_FALLBACK_PREFIX.length)) as {
          request: WithdrawalRequest;
        };
        target = parsed.request;
      }
    }

    if (!target) throw new Error("Withdrawal request not found.");
    const decrypted = decryptPaymentDetails(target.encrypted_details);
    const { encrypted_details: _enc, ...sanitized } = target;
    return {
      request: sanitized,
      decryptedDetails: decrypted,
    };
  });

export type AdminWithdrawalAction = "APPROVE" | "PROCESSING" | "PAID" | "REJECT" | "UNDO";

export const adminUpdateWithdrawalStatus = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      password: string;
      portalId: string;
      requestId: string;
      action: AdminWithdrawalAction;
      utrNumber?: string;
      paymentScreenshotUrl?: string;
      rejectionReason?: string;
      fallbackContactId?: string;
    }) => d,
  )
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: paymentRows, error: pe } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_order: "created_at",
      p_asc: false,
    });
    if (pe) throw new Error(cleanAdminErr(pe.message));

    const portalRow = ((paymentRows ?? []) as Array<Record<string, unknown>>).find(
      (p) => String(p.id) === data.portalId,
    );
    if (!portalRow) throw new Error("Client portal not found.");

    const meta = extractPortalData(portalRow);
    const earnings = { ...meta.referralEarnings };
    let withdrawals = [...(earnings.withdrawals ?? [])];
    let targetIdx = withdrawals.findIndex(
      (w) => w.id === data.requestId || w.request_id === data.requestId,
    );

    // If it was stored in fallback contacts, ingest & reserve it now
    if (targetIdx === -1 && data.fallbackContactId) {
      const { data: contactRows, error: ce } = await supabase.rpc("admin_list", {
        p_password: data.password,
        p_table: "contacts",
        p_order: "created_at",
        p_asc: false,
      });
      if (ce) throw new Error(cleanAdminErr(ce.message));
      const cRow = ((contactRows ?? []) as Array<Record<string, unknown>>).find(
        (c) => String(c.id) === data.fallbackContactId,
      );
      const details = String(cRow?.project_details ?? "");
      if (details.startsWith(WITHDRAWAL_FALLBACK_PREFIX)) {
        const parsed = JSON.parse(details.slice(WITHDRAWAL_FALLBACK_PREFIX.length)) as {
          request: WithdrawalRequest;
        };
        if (parsed?.request) {
          earnings.redeemable_amount = Math.max(
            0,
            (Number(earnings.redeemable_amount) || 0) - parsed.request.amount,
          );
          withdrawals = [parsed.request, ...withdrawals];
          targetIdx = 0;
        }
      }
    }

    if (targetIdx === -1) throw new Error("Withdrawal request not found.");
    const current = withdrawals[targetIdx];
    const now = new Date().toISOString();

    if (data.action !== "UNDO" && (current.status === "PAID" || current.status === "REJECTED")) {
      throw new Error(`Request is already ${current.status} and cannot be modified.`);
    }

    let nextStatus: WithdrawalStatus = current.status;
    let auditNote = "";
    let nextStatements = [...(earnings.statements ?? [])];
    const updated: WithdrawalRequest = { ...current, updated_at: now };

    if (data.action === "UNDO") {
      if (current.status === "PENDING") {
        throw new Error("Request is already PENDING.");
      }
      if (current.status === "REJECTED" && current.released) {
        earnings.redeemable_amount = Math.max(
          0,
          (Number(earnings.redeemable_amount) || 0) - current.amount,
        );
        updated.released = false;
      }
      if (current.status === "PAID") {
        updated.deducted = false;
        updated.utr_number = undefined;
        updated.payment_screenshot_url = undefined;
        updated.paid_at = undefined;
        nextStatements = nextStatements.filter((s) => s.payout_id !== current.request_id);
      }
      updated.rejection_reason = undefined;
      updated.rejected_at = undefined;
      updated.user_notification = undefined;
      nextStatus = "PENDING";
      auditNote = `Reverted from ${current.status} back to PENDING by Admin`;
    } else if (data.action === "APPROVE") {
      nextStatus = "APPROVED";
      auditNote = "Approved by Admin";
      updated.user_notification = `Your withdrawal request ${current.request_id} (₹${current.amount.toLocaleString("en-IN")}) has been approved.`;
    } else if (data.action === "PROCESSING") {
      nextStatus = "PROCESSING";
      auditNote = "Marked as Processing by Admin";
      updated.user_notification = `Your withdrawal request ${current.request_id} is now being processed.`;
    } else if (data.action === "PAID") {
      const utr = (data.utrNumber ?? "").trim();
      if (!utr) throw new Error("Transaction reference / UTR number is required to mark as Paid.");
      if (current.deducted) throw new Error("This withdrawal has already been deducted and paid.");
      nextStatus = "PAID";
      updated.utr_number = utr;
      if (data.paymentScreenshotUrl?.trim()) {
        updated.payment_screenshot_url = data.paymentScreenshotUrl.trim();
      }
      updated.paid_at = now;
      updated.deducted = true;
      auditNote = `Marked as Paid · UTR: ${utr}`;
      updated.user_notification = `₹${current.amount.toLocaleString("en-IN")} has been paid! Transaction Ref: ${utr}.`;

      if (!nextStatements.some((s) => s.payout_id === current.request_id)) {
        nextStatements.unshift({
          id: crypto.randomUUID(),
          payout_id: current.request_id,
          earnings: current.amount,
          tds_deducted: 0,
          net_earnings: current.amount,
          payout_date: now.slice(0, 10),
          status: "Processed",
        });
      }
    } else if (data.action === "REJECT") {
      const reason = (data.rejectionReason ?? "").trim();
      if (!reason) throw new Error("Rejection reason is required.");
      if (current.released) throw new Error("Reserved balance was already released.");
      nextStatus = "REJECTED";
      updated.rejection_reason = reason;
      updated.rejected_at = now;
      updated.released = true;
      earnings.redeemable_amount = (Number(earnings.redeemable_amount) || 0) + current.amount;
      auditNote = `Rejected · Reason: ${reason} (₹${current.amount.toLocaleString("en-IN")} released)`;
      updated.user_notification = `Withdrawal ${current.request_id} was rejected: ${reason}. ₹${current.amount.toLocaleString("en-IN")} has been returned to your available balance.`;
    }

    updated.status = nextStatus;
    updated.audit_logs = [
      ...(current.audit_logs ?? []),
      {
        action: `ADMIN_${data.action}`,
        actor: "Admin",
        timestamp: now,
        note: auditNote,
      },
    ];
    withdrawals[targetIdx] = updated;

    const nextNotes = packPortalNotes(meta.visibleNotes, {
      portal_uid: meta.portalUid,
      invite_code: meta.inviteCode,
      client_phones: meta.clientPhones,
      referral_code: meta.referralCode,
      referral_created_at: meta.referralCreatedAt,
      referral_snapshots: meta.referralSnapshots,
      referral_earnings: {
        ...earnings,
        statements: nextStatements,
        withdrawals,
      },
      journey_stages: meta.journeyStages,
      payment_proofs: meta.paymentProofs,
      proofs_reset_at: meta.proofsResetAt ?? undefined,
      welcome_new_mode: meta.welcomeNewMode,
      upi_qr_url: meta.upiQrUrl || undefined,
    });

    const { error: upsertErr } = await supabase.rpc("admin_upsert", {
      p_password: data.password,
      p_table: "payments",
      p_row: {
        id: String(portalRow.id),
        dashboard_notes: nextNotes,
      } as never,
    });
    if (upsertErr) throw new Error(cleanAdminErr(upsertErr.message));

    if (data.fallbackContactId) {
      await supabase.rpc("admin_delete", {
        p_password: data.password,
        p_table: "contacts",
        p_id: data.fallbackContactId,
      });
    }

    const { encrypted_details: _enc, ...sanitized } = updated;
    return { ok: true, request: sanitized };
  });

export const adminDeleteWithdrawal = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { password: string; portalId: string; requestId: string; fallbackContactId?: string }) => d,
  )
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    if (data.fallbackContactId) {
      const { error: delErr } = await supabase.rpc("admin_delete", {
        p_password: data.password,
        p_table: "contacts",
        p_id: data.fallbackContactId,
      });
      if (delErr) throw new Error(cleanAdminErr(delErr.message));
      return { ok: true };
    }

    const { data: paymentRows, error: pe } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_order: "created_at",
      p_asc: false,
    });
    if (pe) throw new Error(cleanAdminErr(pe.message));

    const portalRow = ((paymentRows ?? []) as Array<Record<string, unknown>>).find(
      (p) => String(p.id) === data.portalId,
    );
    if (!portalRow) throw new Error("Client portal not found.");

    const meta = extractPortalData(portalRow);
    const earnings = { ...meta.referralEarnings };
    const withdrawals = [...(earnings.withdrawals ?? [])];
    const target = withdrawals.find(
      (w) => w.id === data.requestId || w.request_id === data.requestId,
    );
    if (!target) throw new Error("Withdrawal request not found.");

    if (
      ["PENDING", "APPROVED", "PROCESSING"].includes(target.status) &&
      target.reserved &&
      !target.deducted &&
      !target.released
    ) {
      earnings.redeemable_amount = (Number(earnings.redeemable_amount) || 0) + target.amount;
    }

    const nextNotes = packPortalNotes(meta.visibleNotes, {
      portal_uid: meta.portalUid,
      invite_code: meta.inviteCode,
      client_phones: meta.clientPhones,
      referral_code: meta.referralCode,
      referral_created_at: meta.referralCreatedAt,
      referral_snapshots: meta.referralSnapshots,
      referral_earnings: {
        ...earnings,
        withdrawals: withdrawals.filter((w) => w.id !== target.id),
      },
      journey_stages: meta.journeyStages,
      payment_proofs: meta.paymentProofs,
      proofs_reset_at: meta.proofsResetAt ?? undefined,
      welcome_new_mode: meta.welcomeNewMode,
      upi_qr_url: meta.upiQrUrl || undefined,
    });

    const { error: upsertErr } = await supabase.rpc("admin_upsert", {
      p_password: data.password,
      p_table: "payments",
      p_row: {
        id: String(portalRow.id),
        dashboard_notes: nextNotes,
      } as never,
    });
    if (upsertErr) throw new Error(cleanAdminErr(upsertErr.message));

    return { ok: true };
  });
