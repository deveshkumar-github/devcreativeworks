import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  Lock,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Tag,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import { validateDiscountCode, type AppliedDiscount } from "@/lib/discount.functions";
import type { PaymentProof } from "@/lib/portal-meta";
import { findLatestProofForInstallment } from "./use-client-payment-proofs";
import { formatINR, type Installment } from "./portal-types";

export function PaymentSummaryCard({
  total,
  paidAmount,
  remaining,
  progressPct,
  paymentLocked,
  paidCount,
  totalCount,
  onPayRemaining,
  onPayCustom,
}: {
  total: number;
  paidAmount: number;
  remaining: number;
  progressPct: number;
  paymentLocked: boolean;
  paidCount: number;
  totalCount: number;
  onPayRemaining: () => void;
  onPayCustom: () => void;
}) {
  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#2563eb] text-white flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">
              {remaining === 0 && total > 0 ? "Total Settled" : "Balance Remaining"}
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {remaining === 0 && total > 0 ? formatINR(total) : formatINR(remaining)}
              </span>
              {remaining > 0 && (
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  of {formatINR(total)} total
                </span>
              )}
            </div>
          </div>
        </div>

        {remaining > 0 && !paymentLocked && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onPayRemaining}
              className="group inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] px-4 text-sm font-semibold text-white shadow-xs transition hover:brightness-105 tabular-nums"
            >
              Pay {formatINR(remaining)}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={onPayCustom}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-blue-200 bg-white px-4 text-sm font-semibold text-[#1565d8] transition hover:bg-blue-50/70"
            >
              Custom amount
            </button>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">
            Payment Progress ({paidCount} of {totalCount} milestones cleared)
          </span>
          <span className="font-bold text-[#1565d8] tabular-nums">{progressPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-blue-50 overflow-hidden border border-blue-100">
          <div
            className={`h-full rounded-full transition-all ${progressPct >= 100 ? "bg-emerald-500" : "bg-gradient-to-r from-[#1565d8] to-[#f97316]"
              }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
          <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-2.5 sm:p-3">
            <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 truncate">
              Total Amount
            </div>
            <div className="mt-0.5 text-xs sm:text-base font-bold text-slate-900 tabular-nums truncate">
              {formatINR(total)}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-2.5 sm:p-3">
            <div className="text-[10px] sm:text-[11px] font-medium text-emerald-700 truncate">
              Paid
            </div>
            <div className="mt-0.5 text-xs sm:text-base font-bold text-emerald-700 tabular-nums truncate">
              {formatINR(paidAmount)}
            </div>
          </div>
          <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-2.5 sm:p-3">
            <div className="text-[10px] sm:text-[11px] font-medium text-[#1565d8] truncate">
              Remaining
            </div>
            <div className="mt-0.5 text-xs sm:text-base font-bold text-slate-900 tabular-nums truncate">
              {formatINR(remaining)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PaymentScheduleCard({
  installments,
  proofs = [],
  paymentLocked,
  onPayInstallment,
  onUploadProof,
}: {
  installments: Installment[];
  proofs?: PaymentProof[];
  paymentLocked: boolean;
  onPayInstallment: (inst: Installment) => void;
  onUploadProof?: (inst: Installment) => void;
}) {
  const isInstPaid = (inst: Installment) =>
    !!inst.paid || findLatestProofForInstallment(proofs, inst)?.status === "verified";
  const paidCount = installments.filter(isInstPaid).length;
  const sumAmount = installments.reduce((s, i) => s + (Number(i.amount) || 0), 0);

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#3b82f6] text-white shadow-xs flex items-center justify-center shrink-0">
            <ClipboardList className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900">Payment Schedule</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {paidCount} of {installments.length} milestones cleared
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Zero-fee UPI
        </span>
      </div>

      {/* Proportional Segmented Milestone Bar */}
      {installments.length > 0 && sumAmount > 0 && (
        <div className="mb-4">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 gap-0.5 p-0.5">
            {installments.map((inst, i) => {
              const pct = Math.max(8, ((Number(inst.amount) || 0) / sumAmount) * 100);
              const latestProof = findLatestProofForInstallment(proofs, inst);
              const paid = !!inst.paid || latestProof?.status === "verified";
              const verifying = !paid && latestProof?.status === "pending";
              return (
                <div
                  key={inst.id || i}
                  title={`${inst.label} — ${formatINR(Number(inst.amount) || 0)} (${paid ? "Paid" : verifying ? "Verification in Progress" : "Due"})`}
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all ${paid
                    ? "bg-emerald-500"
                    : verifying
                      ? "bg-amber-400"
                      : paymentLocked
                        ? "bg-amber-300"
                        : "bg-blue-500/75"
                    }`}
                />
              );
            })}
          </div>
        </div>
      )}

      {installments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-xs text-slate-500">
          No milestone installments configured. Use the Pay button above for direct UPI payments.
        </div>
      ) : (
        <ul className="space-y-2">
          {installments.map((inst, i) => {
            const latestProof = findLatestProofForInstallment(proofs, inst);
            const paid = !!inst.paid || latestProof?.status === "verified";
            const verifying = !paid && latestProof?.status === "pending";
            const rejected = !paid && latestProof?.status === "rejected";
            return (
              <li
                key={inst.id || i}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition ${paid
                  ? "bg-emerald-50/40 border-emerald-200/80"
                  : verifying
                    ? "bg-amber-50/40 border-amber-200/90"
                    : "bg-white border-slate-200/80 hover:border-slate-300"
                  }`}
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div
                    className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 ${paid
                      ? "bg-emerald-100 text-emerald-700"
                      : verifying
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                      }`}
                  >
                    {paid ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : verifying ? (
                      <Clock className="h-4 w-4 animate-pulse" />
                    ) : (
                      i + 1
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {inst.label}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${paid
                          ? "bg-emerald-100 text-emerald-700"
                          : verifying
                            ? "bg-amber-100 text-amber-800"
                            : rejected
                              ? "bg-rose-100 text-rose-700"
                              : paymentLocked
                                ? "bg-amber-100 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                      >
                        {paid
                          ? "Paid"
                          : verifying
                            ? "Verification in Progress"
                            : rejected
                              ? "Rejected"
                              : paymentLocked
                                ? "Locked"
                                : "Due"}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                      {paid ? (
                        <span>
                          Received
                          {inst.paid_at
                            ? ` · ${new Date(inst.paid_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}`
                            : ""}
                        </span>
                      ) : verifying ? (
                        <span className="text-amber-700 font-medium">
                          Screenshot submitted · Awaiting team verification
                        </span>
                      ) : rejected ? (
                        <span className="text-rose-600 font-medium">
                          {latestProof?.admin_note
                            ? `Rejected: ${latestProof.admin_note}`
                            : "Verification rejected · Please re-upload or pay"}
                        </span>
                      ) : inst.due_date ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-400" /> Due{" "}
                          {new Date(inst.due_date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      ) : (
                        <span>Awaiting payment</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 pl-11 sm:pl-0 shrink-0">
                  <span className="text-sm sm:text-base font-semibold text-slate-900 tabular-nums mr-1">
                    {formatINR(Number(inst.amount) || 0)}
                  </span>
                  {verifying ? (
                    <span className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800">
                      <Clock className="h-3.5 w-3.5 animate-pulse" />
                      <span>Verification in Progress</span>
                    </span>
                  ) : (
                    <>
                      {!paid && onUploadProof && (
                        <button
                          type="button"
                          onClick={() => onUploadProof(inst)}
                          title="Upload payment screenshot for this milestone"
                          className="portal-no-print inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 text-xs font-medium text-[#1565d8] transition hover:bg-blue-100"
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          <span>Upload Proof</span>
                        </button>
                      )}
                      {!paid && !paymentLocked && (
                        <button
                          type="button"
                          onClick={() => onPayInstallment(inst)}
                          className="portal-no-print inline-flex h-8 items-center justify-center rounded-lg bg-slate-900 px-3 text-xs font-medium text-white shadow-2xs transition hover:bg-blue-600"
                        >
                          Pay
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function LockedPaymentBanner({ whatsappNumber }: { whatsappNumber: string }) {
  const waHref = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}`;
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <Lock className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-amber-950">Payments are temporarily locked</h3>
          <p className="mt-0.5 text-xs text-amber-800/90 leading-relaxed">
            Our team will notify you as soon as the next payment window opens. You can still review
            all deliverables and session notes below.
          </p>
        </div>
      </div>
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        className="portal-no-print inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-3.5 text-xs font-medium text-white hover:bg-amber-950 transition"
      >
        <MessageCircle className="h-3.5 w-3.5" /> Contact us
      </a>
    </div>
  );
}

function useLaunchCountdown(launchAt: string | null) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!launchAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [launchAt]);

  const date = launchAt ? new Date(launchAt) : null;
  const valid = !!(date && !isNaN(date.getTime()));
  const diff = valid ? date!.getTime() - nowMs : 0;
  const days = Math.max(0, Math.floor(diff / 86400000));
  const hours = Math.max(0, Math.floor((diff % 86400000) / 3600000));
  const mins = Math.max(0, Math.floor((diff % 3600000) / 60000));
  const secs = Math.max(0, Math.floor((diff % 60000) / 1000));
  const launched = valid && diff <= 0;

  return { date, valid, days, hours, mins, secs, launched };
}

export function TopBarLaunchCountdown({
  launchAt,
  variant = "desktop",
}: {
  launchAt: string | null;
  variant?: "desktop" | "mobile";
}) {
  const { date, valid, days, hours, mins, secs, launched } = useLaunchCountdown(launchAt);
  const pad = (n: number) => String(n).padStart(2, "0");

  const shortDate = valid
    ? date!.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";
  const shortTime = valid
    ? date!.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : "";
  const fullTooltip = valid
    ? `Target Website Launch · ${date!.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })}, ${shortTime}`
    : "Target Website Launch · Coming Soon";

  if (variant === "mobile") {
    return (
      <div className="md:hidden border-t border-orange-100/80 bg-orange-50/45 px-3.5 py-1.5 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0 text-slate-600">
          {valid && !launched ? (
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse shrink-0" />
          ) : (
            <Rocket
              className={`h-3 w-3 shrink-0 ${launched ? "text-emerald-600" : "text-blue-600"}`}
            />
          )}
          <span className="font-medium text-slate-700 truncate">Target Launch</span>
          {valid && !launched && (
            <span suppressHydrationWarning className="text-slate-400 truncate tabular-nums">
              · {shortDate}, {shortTime}
            </span>
          )}
        </div>
        {!valid ? (
          <span className="font-semibold text-slate-700 shrink-0">Coming Soon</span>
        ) : launched ? (
          <span className="font-semibold text-emerald-700 shrink-0">Live &amp; Launched</span>
        ) : (
          <span suppressHydrationWarning className="font-bold text-slate-900 tabular-nums shrink-0">
            {pad(days)}d {pad(hours)}h {pad(mins)}m {pad(secs)}s
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      title={fullTooltip}
      suppressHydrationWarning
      className={`hidden md:inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 text-xs shrink-0 ${
        launched
          ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
          : valid
            ? "border-orange-200/80 bg-orange-50/60 text-slate-800"
            : "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        {valid && !launched ? (
          <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse shrink-0" />
        ) : (
          <Rocket
            className={`h-3.5 w-3.5 shrink-0 ${launched ? "text-emerald-600" : "text-[#1565d8]"}`}
          />
        )}
        <span className="font-medium text-slate-600 hidden xl:inline">Target Website Launch</span>
        <span className="font-medium text-slate-600 xl:hidden">Launch</span>
      </span>

      {!valid ? (
        <span className="font-semibold text-slate-800">Coming Soon</span>
      ) : launched ? (
        <span className="font-semibold text-emerald-700">Live &amp; Launched</span>
      ) : (
        <>
          <span
            suppressHydrationWarning
            className="hidden 2xl:inline text-[11px] text-slate-500 tabular-nums"
          >
            {shortDate}, {shortTime}
          </span>
          <span
            suppressHydrationWarning
            className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums"
          >
            <span className="rounded bg-white/90 border border-orange-200/70 px-1.5 py-0.5 leading-none">
              {pad(days)}d
            </span>
            <span className="rounded bg-white/90 border border-orange-200/70 px-1.5 py-0.5 leading-none">
              {pad(hours)}h
            </span>
            <span className="rounded bg-white/90 border border-orange-200/70 px-1.5 py-0.5 leading-none">
              {pad(mins)}m
            </span>
            <span className="rounded bg-white/90 border border-orange-200/70 px-1.5 py-0.5 leading-none">
              {pad(secs)}s
            </span>
          </span>
        </>
      )}
    </div>
  );
}

export function LaunchCard({ launchAt }: { launchAt: string | null }) {
  const { date, valid, days, hours, mins, secs, launched } = useLaunchCountdown(launchAt);

  return (
    <section className="group rounded-2xl border border-orange-100 bg-white p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-110 group-hover:-rotate-6 ${launched
            ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white"
            : valid
              ? "bg-gradient-to-br from-[#f97316] to-amber-500 text-white"
              : "bg-gradient-to-br from-[#1565d8] to-[#3b82f6] text-white"
            }`}
        >
          <Rocket className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Target Website Launch</span>
            {valid && !launched && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-medium text-orange-700">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" /> Live
              </span>
            )}
          </div>
          {!valid ? (
            <>
              <div className="mt-0.5 text-base font-semibold text-slate-900">Coming Soon</div>
              <p className="mt-0.5 text-xs text-slate-500">
                Launch date will be confirmed once final review is complete.
              </p>
            </>
          ) : launched ? (
            <>
              <div className="mt-0.5 text-base font-semibold text-emerald-700">
                Live &amp; Launched
              </div>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {date!.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </>
          ) : (
            <>
              <div className="mt-0.5 text-sm sm:text-base font-semibold text-slate-900">
                {date!.toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {date!.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {[
                  { v: days, label: "Days" },
                  { v: hours, label: "Hrs" },
                  { v: mins, label: "Min" },
                  { v: secs, label: "Sec" },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl bg-orange-50/60 border border-orange-100 px-2 py-2 text-center"
                  >
                    <div className="text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                      {String(unit.v).padStart(2, "0")}
                    </div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function DiscountCodeCard({
  payableAmount,
  appliedDiscount,
  onApply,
  onClear,
}: {
  payableAmount: number;
  appliedDiscount: AppliedDiscount | null;
  onApply: (d: AppliedDiscount) => void;
  onClear: () => void;
}) {
  const validateFn = useServerFn(validateDiscountCode);
  const [codeInput, setCodeInput] = useState(appliedDiscount?.code || "");
  const [busy, setBusy] = useState(false);

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setBusy(true);
    try {
      const res = await validateFn({
        data: { code: codeInput.trim().toUpperCase(), amount: payableAmount },
      });
      onApply(res);
      toast.success(`Discount code ${res.code} applied (-${formatINR(res.discountAmount)})`);
    } catch (err) {
      toast.error((err as Error).message || "Invalid discount code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-orange-200/80 bg-white p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-orange-50 border border-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <Tag className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Have a Discount Code?</h3>
            <p className="text-xs text-slate-500">
              Apply an active promo code before scanning your UPI payment QR.
            </p>
          </div>
        </div>
      </div>

      {appliedDiscount ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <div className="text-xs text-emerald-950">
              <span className="font-mono font-bold">{appliedDiscount.code}</span> applied ·{" "}
              <span className="font-semibold text-emerald-700 tabular-nums">
                -{formatINR(appliedDiscount.discountAmount)} off
              </span>{" "}
              <span className="text-slate-600 tabular-nums">
                (Payable on ₹{appliedDiscount.originalAmount.toLocaleString("en-IN")}:{" "}
                <strong>{formatINR(appliedDiscount.finalAmount)}</strong>)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClear();
              setCodeInput("");
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <X className="h-3 w-3" /> Remove
          </button>
        </div>
      ) : (
        <form onSubmit={handleApply} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
            placeholder="Enter discount code (e.g. WELCOME10)"
            className="flex-1 rounded-xl border border-slate-200 bg-[#F7FAFF] px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#1565d8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
          <button
            type="submit"
            disabled={busy || !codeInput.trim() || payableAmount <= 0}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-blue-600 px-4 text-xs font-semibold text-white transition disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Tag className="h-3.5 w-3.5" />
            )}
            Apply Code
          </button>
        </form>
      )}
    </section>
  );
}
