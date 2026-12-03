import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import QRCode from "qrcode";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  MessageCircle,
  QrCode,
  Tag,
  X,
} from "lucide-react";
import { validateDiscountCode, type AppliedDiscount } from "@/lib/discount.functions";
import type { PaymentProof } from "@/lib/portal-meta";
import { PaymentScreenshotUploadForm } from "./PortalPaymentProofs";
import { formatINR, type DashNote } from "./portal-types";

export function ImportantNotesModal({
  notes,
  projectTitle,
  onAgree,
}: {
  notes: DashNote[];
  projectTitle: string;
  onAgree: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="portal-shell fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col pb-[env(safe-area-inset-bottom)]"
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 shrink-0" />
        <div className="px-5 py-4 sm:px-6 border-b border-slate-100 flex items-center gap-3 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900">Important Project Notes</h3>
            <p className="text-xs text-slate-500 truncate">{projectTitle}</p>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          <ol className="space-y-2.5">
            {notes.map((n, i) => {
              const warn = n.tone === "warning";
              return (
                <li
                  key={i}
                  className={`rounded-xl border p-3.5 flex gap-3 ${
                    warn ? "bg-amber-50/70 border-amber-200" : "bg-slate-50/70 border-slate-200/80"
                  }`}
                >
                  <div
                    className={`h-6 w-6 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold ${
                      warn
                        ? "bg-amber-500 text-white"
                        : "bg-white border border-slate-200 text-slate-700"
                    }`}
                  >
                    {warn ? <AlertTriangle className="w-3.5 h-3.5" /> : i + 1}
                  </div>
                  <div className="min-w-0">
                    {n.title && (
                      <div
                        className={`text-xs font-semibold ${
                          warn ? "text-amber-950" : "text-slate-900"
                        }`}
                      >
                        {n.title}
                      </div>
                    )}
                    <div
                      className={`text-xs leading-relaxed mt-0.5 whitespace-pre-line ${
                        warn ? "text-amber-900/90" : "text-slate-600"
                      }`}
                    >
                      {n.body}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white">
          <button
            type="button"
            onClick={onAgree}
            className="w-full h-11 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-xs hover:bg-slate-800 transition inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" /> I understand &amp; continue
          </button>
          <div className="text-[11px] text-slate-400 text-center mt-2">
            You can review these notes anytime from the portal menu.
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function CustomAmountModal({
  max,
  value,
  onChange,
  onConfirm,
  onClose,
}: {
  max: number;
  value: string;
  onChange: (v: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const num = Number(value) || 0;
  const presets = [
    max > 0 ? { label: "Full remaining", amount: max } : null,
    max >= 200 ? { label: "50%", amount: Math.round(max / 2) } : null,
  ].filter(Boolean) as Array<{ label: string; amount: number }>;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="portal-shell fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 w-full sm:max-w-sm p-6 pt-3 sm:pt-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Enter custom amount</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Remaining balance: {formatINR(max)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg font-medium">
            ₹
          </span>
          <input
            autoFocus
            type="number"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8 pr-4 py-3 text-xl font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15"
            placeholder="0"
          />
        </div>

        {presets.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange(String(p.amount))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition tabular-nums"
              >
                {p.label} ({formatINR(p.amount)})
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onConfirm}
          disabled={num <= 0}
          className="mt-5 h-10 w-full rounded-xl bg-slate-900 text-sm font-medium text-white shadow-xs hover:bg-slate-800 transition disabled:opacity-40"
        >
          Continue to QR code
        </button>
      </motion.div>
    </motion.div>
  );
}

function maskUpiId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const atIdx = trimmed.indexOf("@");
  const base = atIdx > 0 ? trimmed.slice(0, atIdx) : trimmed;
  const tail = base.length >= 4 ? base.slice(-4) : trimmed.slice(-4);
  return `******${tail}`;
}

function buildUpiUri({
  pa,
  pn,
  amount,
  note,
}: {
  pa: string;
  pn: string;
  amount: number;
  note: string;
}): string {
  const cleanPa = pa.trim().replace(/\s+/g, "");
  if (!cleanPa) return "";
  const cleanPn =
    pn
      .trim()
      .replace(/[^A-Za-z0-9 ._-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 50) || "Dev Creative Works";

  // Keep raw '@' in pa= and %20 for spaces (URLSearchParams encodes '@' as '%40' and space as '+', which many UPI apps reject)
  const parts = [`pa=${cleanPa}`, `pn=${encodeURIComponent(cleanPn)}`];

  if (amount > 0) {
    const formattedAm = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    parts.push(`am=${formattedAm}`);
  }

  parts.push("cu=INR");

  const cleanTn = note
    .replace(/[^A-Za-z0-9 .-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 45);
  if (cleanTn) {
    parts.push(`tn=${encodeURIComponent(cleanTn)}`);
  }

  return `upi://pay?${parts.join("&")}`;
}

export function QRModal({
  portalUid,
  installmentId,
  amount,
  label,
  upiId,
  upiName,
  upiQrUrl = "",
  whatsappNumber,
  projectTitle,
  hasActiveDiscounts = false,
  initialAppliedDiscount = null,
  onAppliedDiscountChange,
  doneLabel = "Done",
  onClose,
}: {
  portalUid: string;
  installmentId?: string | null;
  amount: number;
  label: string;
  upiId: string;
  upiName: string;
  upiQrUrl?: string;
  whatsappNumber: string;
  projectTitle: string;
  hasActiveDiscounts?: boolean;
  initialAppliedDiscount?: AppliedDiscount | null;
  onAppliedDiscountChange?: (d: AppliedDiscount | null) => void;
  doneLabel?: string;
  onClose: () => void;
}) {
  const validateDiscountFn = useServerFn(validateDiscountCode);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trimmedUpiQrUrl = upiQrUrl.trim();
  const [qrMode, setQrMode] = useState<"official" | "amount">(
    trimmedUpiQrUrl ? "official" : "amount",
  );
  const [confirmed, setConfirmed] = useState(false);
  const [submittedProof, setSubmittedProof] = useState<PaymentProof | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [discountInput, setDiscountInput] = useState(initialAppliedDiscount?.code || "");
  const [applyingDiscount, setApplyingDiscount] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<AppliedDiscount | null>(() =>
    initialAppliedDiscount && initialAppliedDiscount.originalAmount === amount
      ? initialAppliedDiscount
      : null,
  );

  // If user pre-applied a discount code in the Payments tab for a different base amount, revalidate cleanly for this QR amount
  useEffect(() => {
    let cancelled = false;
    if (
      initialAppliedDiscount?.code &&
      initialAppliedDiscount.originalAmount !== amount &&
      amount > 0
    ) {
      validateDiscountFn({ data: { code: initialAppliedDiscount.code, amount } })
        .then((res) => {
          if (!cancelled) setAppliedDiscount(res);
        })
        .catch(() => {
          if (!cancelled) setAppliedDiscount(null);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [
    initialAppliedDiscount?.code,
    initialAppliedDiscount?.originalAmount,
    amount,
    validateDiscountFn,
  ]);

  const payableAmount =
    appliedDiscount && appliedDiscount.originalAmount === amount
      ? appliedDiscount.finalAmount
      : amount;

  async function handleApplyDiscount(e: React.FormEvent) {
    e.preventDefault();
    if (!discountInput.trim()) return;
    setApplyingDiscount(true);
    try {
      const res = await validateDiscountFn({
        data: { code: discountInput.trim().toUpperCase(), amount },
      });
      setAppliedDiscount(res);
      onAppliedDiscountChange?.(res);
      toast.success(`Discount ${res.code} applied (-${formatINR(res.discountAmount)})`);
    } catch (err) {
      toast.error((err as Error).message || "Invalid discount code");
    } finally {
      setApplyingDiscount(false);
    }
  }

  const upiUrl = useMemo(
    () =>
      buildUpiUri({
        pa: upiId,
        pn: upiName,
        amount: payableAmount,
        note: `${projectTitle} - ${label}`,
      }),
    [upiId, upiName, payableAmount, label, projectTitle],
  );

  useEffect(() => {
    if (qrMode !== "official" && canvasRef.current && upiUrl) {
      QRCode.toCanvas(canvasRef.current, upiUrl, {
        width: 224,
        margin: 3,
        errorCorrectionLevel: "M",
        color: { dark: "#000000", light: "#ffffff" },
      }).catch(() => {});
    }
  }, [upiUrl, qrMode]);

  const utrSuffix = submittedProof?.utr_ref
    ? `%0A*UTR:* ${encodeURIComponent(submittedProof.utr_ref)}`
    : "";
  const discountSuffix = appliedDiscount
    ? `%0A*Discount Code:* ${encodeURIComponent(appliedDiscount.code)} (-₹${appliedDiscount.discountAmount.toLocaleString("en-IN")})`
    : "";
  const whatsappMessage = `Hi Dev Creative Works! I've made a payment.%0A%0A*Project:* ${encodeURIComponent(projectTitle)}%0A*For:* ${encodeURIComponent(label)}%0A*Amount:* ₹${payableAmount.toLocaleString("en-IN")}${discountSuffix}${utrSuffix}%0A%0APlease confirm receipt. Thank you!`;
  const whatsappUrl = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}?text=${whatsappMessage}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="portal-shell fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 30, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300" />
        <div className="px-6 pt-4 sm:pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Pay via UPI</div>
            <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
              <div className="text-2xl font-semibold text-slate-900 tabular-nums">
                {formatINR(payableAmount)}
              </div>
              {appliedDiscount && payableAmount < amount && (
                <span className="text-xs font-medium text-slate-400 line-through tabular-nums">
                  {formatINR(amount)}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[240px]">{label}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!confirmed ? (
          <div className="p-6 max-h-[82vh] overflow-y-auto">
            {upiId || trimmedUpiQrUrl ? (
              <>
                <div className="mx-auto w-fit rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xs">
                  {qrMode === "official" && trimmedUpiQrUrl ? (
                    <img
                      src={trimmedUpiQrUrl}
                      alt="UPI QR Code"
                      className="block h-[224px] w-[224px] rounded-lg object-contain bg-white"
                    />
                  ) : (
                    <canvas ref={canvasRef} className="block rounded-lg" />
                  )}
                </div>

                <p className="text-center text-xs text-slate-600 mt-3 inline-flex w-full items-center justify-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-slate-400" /> Scan with GPay, PhonePe, or
                  Paytm
                </p>

                {qrMode !== "amount" && (
                  <p className="mt-1 text-center text-[11px] font-semibold text-[#1565d8] tabular-nums">
                    Enter {formatINR(payableAmount)} inside your UPI app
                  </p>
                )}

                {upiId && trimmedUpiQrUrl && (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQrMode("official")}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        qrMode === "official"
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Verified QR
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrMode("amount")}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        qrMode === "amount"
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Auto-Fill {formatINR(payableAmount)}
                    </button>
                  </div>
                )}

                {upiId && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                        UPI ID
                      </div>
                      <div className="text-xs font-mono font-medium text-slate-800 truncate">
                        {maskUpiId(upiId)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(upiId.trim());
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 1500);
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition shrink-0"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center text-sm text-slate-500 py-6">
                UPI ID is not configured yet. Please contact us on WhatsApp to complete payment.
              </div>
            )}

            {(hasActiveDiscounts || appliedDiscount) && (
              <div className="mt-3">
                {appliedDiscount ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="text-emerald-900">
                      <span className="font-mono font-bold">{appliedDiscount.code}</span> ·{" "}
                      <strong className="text-emerald-700">
                        -{formatINR(appliedDiscount.discountAmount)} off
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedDiscount(null);
                        onAppliedDiscountChange?.(null);
                        setDiscountInput("");
                      }}
                      className="text-[11px] font-semibold text-slate-600 hover:text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyDiscount} className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-orange-500" />
                      <input
                        type="text"
                        value={discountInput}
                        onChange={(e) =>
                          setDiscountInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                        }
                        placeholder="Discount code"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 py-1.5 text-xs font-mono uppercase text-slate-900 placeholder:font-sans placeholder:normal-case focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={applyingDiscount || !discountInput.trim()}
                      className="h-8 rounded-lg bg-slate-900 px-3 text-[11px] font-semibold text-white hover:bg-blue-600 disabled:opacity-50 inline-flex items-center gap-1"
                    >
                      {applyingDiscount ? <Loader2 className="h-3 w-3 animate-spin" /> : "Apply"}
                    </button>
                  </form>
                )}
              </div>
            )}

            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-500 text-center">
              After completing payment, tap below to upload your payment screenshot.
            </div>

            <button
              type="button"
              onClick={() => setConfirmed(true)}
              className="mt-3 h-10 w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-medium text-white shadow-2xs transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" /> Done · Upload Screenshot
            </button>
          </div>
        ) : submittedProof ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Payment Screenshot Submitted</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Your payment screenshot has been securely delivered to our Admin verification team.
              (Hidden in the client portal for privacy.)
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-medium text-white transition"
            >
              <MessageCircle className="w-4 h-4" /> Notify on WhatsApp
            </a>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 h-10 w-full rounded-xl bg-slate-900 hover:bg-blue-600 text-xs font-semibold text-white transition"
            >
              {doneLabel}
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto space-y-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Upload Payment Completion Screenshot
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Attach your payment screenshot below so our team can verify and mark this milestone
                paid.
              </p>
            </div>

            <PaymentScreenshotUploadForm
              portalUid={portalUid}
              presetInstallmentId={installmentId ?? null}
              presetLabel={label}
              presetAmount={payableAmount}
              presetNote={
                appliedDiscount
                  ? `Discount ${appliedDiscount.code} (-${formatINR(appliedDiscount.discountAmount)} off ${formatINR(amount)})`
                  : ""
              }
              lockTarget
              compact
              onSubmitted={(proof) => setSubmittedProof(proof)}
            />

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Or send via WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setConfirmed(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                ← Back to QR
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
