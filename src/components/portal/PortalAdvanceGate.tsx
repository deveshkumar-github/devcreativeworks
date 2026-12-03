import { useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Wallet,
  XCircle,
} from "lucide-react";
import type { PaymentProof } from "@/lib/portal-meta";
import { useSiteLogo } from "@/lib/use-site-logo";
import { formatINR, type Installment } from "./portal-types";

/**
 * Blocks full Client Portal access until the Advance Payment milestone is verified/paid.
 * Displays Pay + Done / Upload Screenshot when unpaid/rejected, and a central-team
 * verification confirmation once a screenshot is uploaded / access is requested.
 */
export function PortalAdvanceGate({
  projectTitle,
  logoUrl,
  portalUid,
  advanceInstallment,
  latestProof,
  whatsappNumber,
  paymentLocked,
  onPayAdvance,
  onUploadScreenshot,
  onRefreshStatus,
}: {
  projectTitle: string;
  logoUrl?: string | null;
  portalUid: string;
  advanceInstallment: Installment;
  latestProof?: PaymentProof;
  whatsappNumber: string;
  paymentLocked: boolean;
  onPayAdvance: () => void;
  onUploadScreenshot: () => void;
  onRefreshStatus: () => Promise<void>;
}) {
  const siteLogoUrl = useSiteLogo();
  const router = useRouter();
  const [checking, setChecking] = useState(false);

  const advanceAmount = Number(advanceInstallment.amount) || 0;
  const isPending = latestProof?.status === "pending";
  const isRejected = latestProof?.status === "rejected";
  const waHref = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}`;

  async function handleCheckStatus() {
    setChecking(true);
    try {
      await onRefreshStatus();
      await router.invalidate();
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="portal-shell min-h-screen bg-[#F7FAFF] flex flex-col justify-center px-3.5 sm:px-6 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-lg space-y-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 shadow-2xs">
            <img src={siteLogoUrl} alt="Dev Creative Works" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold text-slate-800">Dev Creative Works</span>
          </div>
          <Link
            to="/client-portal"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs hover:text-rose-600 hover:border-rose-200 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden rounded-3xl border border-blue-200/80 bg-white shadow-sm"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />

          {/* Client Identity Strip */}
          <div className="bg-[#F7FAFF] border-b border-blue-100 px-6 py-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl border border-blue-100 bg-white p-1.5 shadow-2xs flex items-center justify-center shrink-0">
              {logoUrl ? (
                <img src={logoUrl} alt={projectTitle} className="h-full w-full object-contain" />
              ) : (
                <Sparkles className="h-5 w-5 text-[#1565d8]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">{projectTitle}</div>
              <div className="text-[11px] font-mono text-slate-500 truncate">{portalUid}</div>
            </div>
          </div>

          {isPending ? (
            <div className="p-6 sm:p-8 text-center space-y-5">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 shadow-2xs">
                <Clock className="h-8 w-8 animate-pulse" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-semibold text-amber-800">
                  <ShieldCheck className="h-3.5 w-3.5" /> Access Requested · Verification Pending
                </span>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  Your payment is being verified by our central team.
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  After verification, our team will get back to you soon. Once verified, your Client
                  Portal workspace will unlock automatically.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-[#F7FAFF] p-3.5 text-left space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {latestProof.installment_label || advanceInstallment.label}
                  </span>
                  <span className="font-bold text-[#1565d8] tabular-nums">
                    {formatINR(Number(latestProof.amount) || advanceAmount)}
                  </span>
                </div>
                {latestProof.utr_ref && (
                  <div className="text-[11px] font-mono text-slate-500">
                    UTR: {latestProof.utr_ref}
                  </div>
                )}
                <div className="text-[11px] text-slate-400">
                  Submitted{" "}
                  {new Date(latestProof.submitted_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCheckStatus()}
                  disabled={checking}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] text-sm font-semibold text-white shadow-xs hover:brightness-105 disabled:opacity-60 transition"
                >
                  <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
                  {checking ? "Checking Verification Status..." : "Refresh Verification Status"}
                </button>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
                >
                  <MessageCircle className="h-4 w-4" /> Contact Support on WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-5">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-[#1565d8]">
                  <Lock className="h-7 w-7" />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-semibold text-amber-800">
                  Advance Payment Required
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                  Complete Advance Payment to Access Your Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  To access your Client Portal, please complete the advance payment below and upload
                  your payment screenshot to request access.
                </p>
              </div>

              {isRejected && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5 flex items-start gap-2.5 text-left">
                  <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-800 leading-relaxed">
                    <span className="font-semibold">Previous screenshot was rejected.</span>{" "}
                    {latestProof?.admin_note
                      ? latestProof.admin_note
                      : "Please complete the payment and re-upload a valid screenshot."}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-blue-100 bg-[#F7FAFF] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#2563eb] text-white flex items-center justify-center shrink-0">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {advanceInstallment.label}
                    </div>
                    <div className="text-[11px] text-slate-500">Status: Due</div>
                  </div>
                </div>
                <div className="text-lg font-bold text-slate-900 tabular-nums shrink-0">
                  {formatINR(advanceAmount)}
                </div>
              </div>

              <div className="space-y-2.5">
                {!paymentLocked && (
                  <button
                    type="button"
                    onClick={onPayAdvance}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] text-sm font-semibold text-white shadow-xs hover:brightness-105 active:scale-[0.99] transition tabular-nums"
                  >
                    <Wallet className="h-4 w-4" /> Pay {formatINR(advanceAmount)} via UPI
                  </button>
                )}

                <button
                  type="button"
                  onClick={onUploadScreenshot}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold text-white shadow-xs active:scale-[0.99] transition"
                >
                  <UploadCloud className="h-4 w-4" /> Done · Upload Screenshot &amp; Request Access
                </button>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" /> Need Help? WhatsApp Support
                </a>
              </div>
            </div>
          )}
        </motion.div>

        <p className="text-center text-[11px] text-slate-500 flex items-center justify-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Verified securely by Dev
          Creative Works Central Team
        </p>
      </div>
    </div>
  );
}
