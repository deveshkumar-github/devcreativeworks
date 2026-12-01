import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Receipt,
  RefreshCw,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { getClientPaymentProofs, submitClientPaymentProof } from "@/lib/payments.functions";
import type { PaymentProof } from "@/lib/portal-meta";
import { formatINR, type Installment } from "./portal-types";

const LOCAL_CACHE_PREFIX = "dcw_payment_proofs_";

function readLocalProofs(portalUid: string): PaymentProof[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_CACHE_PREFIX}${portalUid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PaymentProof[]) : [];
  } catch {
    return [];
  }
}

function writeLocalProofs(portalUid: string, proofs: PaymentProof[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${LOCAL_CACHE_PREFIX}${portalUid}`, JSON.stringify(proofs));
  } catch {
    /* ignore quota errors */
  }
}

function mergeProofs(serverProofs: PaymentProof[], localProofs: PaymentProof[]): PaymentProof[] {
  const byId = new Map<string, PaymentProof>();
  for (const p of localProofs) {
    if (p && p.id) byId.set(p.id, p);
  }
  for (const p of serverProofs) {
    if (p && p.id) byId.set(p.id, p);
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime(),
  );
}

export function PaymentScreenshotUploadForm({
  portalUid,
  installments = [],
  presetInstallmentId = null,
  presetLabel = "Payment Transfer",
  presetAmount = 0,
  lockTarget = false,
  compact = false,
  onSubmitted,
}: {
  portalUid: string;
  installments?: Installment[];
  presetInstallmentId?: string | null;
  presetLabel?: string;
  presetAmount?: number;
  lockTarget?: boolean;
  compact?: boolean;
  onSubmitted?: (proof: PaymentProof) => void;
}) {
  const qc = useQueryClient();
  const submitProofFn = useServerFn(submitClientPaymentProof);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const unpaidInsts = installments.filter((i) => !i.paid);
  const [selectedInstKey, setSelectedInstKey] = useState<string>(
    presetInstallmentId || (unpaidInsts[0]?.id ? String(unpaidInsts[0].id) : "custom"),
  );
  const [label, setLabel] = useState<string>(presetLabel);
  const [amount, setAmount] = useState<string>(presetAmount > 0 ? String(presetAmount) : "");
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const [utrRef, setUtrRef] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (lockTarget) {
      setLabel(presetLabel);
      setAmount(presetAmount > 0 ? String(presetAmount) : "");
      setSelectedInstKey(presetInstallmentId || "custom");
    }
  }, [lockTarget, presetInstallmentId, presetLabel, presetAmount]);

  function handleSelectMilestone(val: string) {
    setSelectedInstKey(val);
    if (val === "custom") {
      setLabel("Custom / Direct Payment");
      return;
    }
    const found = installments.find((i, idx) => String(i.id || idx) === val);
    if (found) {
      setLabel(found.label);
      setAmount(String(Number(found.amount) || ""));
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image screenshot (PNG, JPG, WebP)");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Screenshot must be under 10 MB");
      return;
    }
    setUploadingImage(true);
    try {
      const res = await uploadImageToCloudinary(file);
      setScreenshotUrl(res.url);
      toast.success("Screenshot uploaded! Tap Submit to attach it to your portal.");
    } catch (e) {
      toast.error((e as Error).message || "Screenshot upload failed");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const submitMutation = useMutation({
    mutationFn: () =>
      submitProofFn({
        data: {
          portalUid,
          installmentId: selectedInstKey !== "custom" ? selectedInstKey : presetInstallmentId,
          installmentLabel: label.trim() || "Payment Transfer",
          amount: Number(amount) || 0,
          screenshotUrl,
          utrRef: utrRef.trim(),
          note: note.trim(),
        },
      }),
    onSuccess: (res) => {
      const cached = readLocalProofs(portalUid);
      const merged = mergeProofs(res.proofs, [res.proof, ...cached]);
      writeLocalProofs(portalUid, merged);
      qc.setQueryData(["client-payment-proofs", portalUid], merged);
      qc.invalidateQueries({ queryKey: ["client-payment-proofs", portalUid] });
      toast.success("Payment screenshot submitted for verification!");
      setScreenshotUrl("");
      setUtrRef("");
      setNote("");
      onSubmitted?.(res.proof);
    },
    onError: (e: Error) => toast.error(e.message || "Failed to submit screenshot"),
  });

  return (
    <div className={compact ? "space-y-3 text-left" : "space-y-4 text-left"}>
      {!lockTarget && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Payment For</label>
            {installments.length > 0 ? (
              <select
                value={selectedInstKey}
                onChange={(e) => handleSelectMilestone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              >
                {installments.map((inst, idx) => (
                  <option key={inst.id || idx} value={String(inst.id || idx)}>
                    {inst.label} · {formatINR(Number(inst.amount) || 0)}
                    {inst.paid ? " (Paid)" : ""}
                  </option>
                ))}
                <option value="custom">Other / Custom Amount</option>
              </select>
            ) : (
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Advance Payment"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Amount Paid (₹)
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 15000"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
        </div>
      )}

      {/* Cloudinary Image Upload Zone */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {screenshotUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-emerald-200 bg-slate-50">
          <img
            src={screenshotUrl}
            alt="Payment screenshot preview"
            className="max-h-52 w-full object-contain bg-slate-950/5"
          />
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-800 shadow-xs hover:bg-slate-50"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => setScreenshotUrl("")}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-xs hover:text-red-600"
              aria-label="Remove screenshot"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploadingImage}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`w-full rounded-xl border-2 border-dashed p-4 text-center transition flex flex-col items-center justify-center gap-1.5 ${
            dragging
              ? "border-blue-500 bg-blue-50"
              : "border-blue-200 bg-[#F7FAFF] hover:border-blue-400 hover:bg-blue-50/40"
          }`}
        >
          {uploadingImage ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <span className="text-xs font-medium text-blue-700">
                Uploading screenshot to Cloudinary...
              </span>
            </>
          ) : (
            <>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-blue-100 text-blue-600 shadow-2xs">
                <UploadCloud className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold text-slate-800">
                Upload Payment Screenshot
              </span>
              <span className="text-[11px] text-slate-500">
                Tap or drag &amp; drop GPay / PhonePe / Paytm / Bank screenshot
              </span>
            </>
          )}
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            UTR / Transaction ID (optional)
          </label>
          <input
            type="text"
            value={utrRef}
            onChange={(e) => setUtrRef(e.target.value)}
            placeholder="e.g. 429108374612"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Note (optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Paid via GPay"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </div>
      </div>

      <button
        type="button"
        disabled={!screenshotUrl || uploadingImage || submitMutation.isPending}
        onClick={() => submitMutation.mutate()}
        className="h-10 w-full rounded-xl bg-[#1565d8] hover:bg-blue-700 text-xs font-semibold text-white shadow-2xs transition flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {submitMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        {submitMutation.isPending ? "Saving screenshot..." : "Submit Payment Screenshot"}
      </button>
    </div>
  );
}

export function PaymentProofModal({
  portalUid,
  installment,
  onClose,
}: {
  portalUid: string;
  installment: Installment;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="portal-shell fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 36, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 24, opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300" />
        <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-blue-600">Upload Payment Screenshot</div>
            <h3 className="text-base font-semibold text-slate-900 truncate">{installment.label}</h3>
            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
              Amount: {formatINR(Number(installment.amount) || 0)}
            </p>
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

        <div className="p-5">
          <PaymentScreenshotUploadForm
            portalUid={portalUid}
            presetInstallmentId={installment.id ?? null}
            presetLabel={installment.label}
            presetAmount={Number(installment.amount) || 0}
            lockTarget
            compact
            onSubmitted={() => onClose()}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

export function PaymentProofsCard({
  portalUid,
  initialProofs,
  installments,
  defaultAmount,
}: {
  portalUid: string;
  initialProofs: PaymentProof[];
  installments: Installment[];
  defaultAmount: number;
}) {
  const fetchProofs = useServerFn(getClientPaymentProofs);
  const [showUpload, setShowUpload] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localProofs, setLocalProofs] = useState<PaymentProof[]>(() => readLocalProofs(portalUid));

  const {
    data: serverProofs,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["client-payment-proofs", portalUid],
    queryFn: () => fetchProofs({ data: { portalUid } }),
    initialData: initialProofs,
    refetchInterval: 15000,
  });

  const proofs = mergeProofs(serverProofs ?? initialProofs, localProofs);

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 text-[#1565d8] flex items-center justify-center shrink-0">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900">
              Payment Screenshots &amp; Receipts
            </h2>
            <p className="text-xs text-slate-500">
              Upload your UPI / bank transfer screenshot after completing payment.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? "animate-spin text-blue-600" : ""}`}
            />
            Sync
          </button>
          <button
            type="button"
            onClick={() => setShowUpload((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1565d8] hover:bg-blue-700 px-3.5 text-xs font-semibold text-white transition"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            {showUpload ? "Hide Upload" : "Upload Screenshot"}
          </button>
        </div>
      </div>

      {showUpload && (
        <div className="rounded-xl border border-blue-100 bg-[#F7FAFF] p-4">
          <PaymentScreenshotUploadForm
            portalUid={portalUid}
            installments={installments}
            presetAmount={defaultAmount}
            onSubmitted={(proof) => {
              const next = mergeProofs(proofs, [proof]);
              writeLocalProofs(portalUid, next);
              setLocalProofs(next);
              setShowUpload(false);
            }}
          />
        </div>
      )}

      {proofs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div className="text-xs font-medium text-slate-700">
            No payment screenshots uploaded yet
          </div>
          <div className="text-[11px] text-slate-500">
            Click &ldquo;Upload Screenshot&rdquo; above or upload right after paying via QR code.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {proofs.map((proof) => {
            const isVerified = proof.status === "verified";
            const isRejected = proof.status === "rejected";
            return (
              <div
                key={proof.id}
                className="rounded-xl border border-slate-200/80 bg-[#F7FAFF]/60 p-3 flex gap-3 items-start"
              >
                <button
                  type="button"
                  onClick={() => setPreviewUrl(proof.screenshot_url)}
                  className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white"
                  title="View full screenshot"
                >
                  <img
                    src={proof.screenshot_url}
                    alt={proof.installment_label}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {proof.installment_label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isVerified
                          ? "bg-emerald-100 text-emerald-700"
                          : isRejected
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isVerified ? (
                        <>
                          <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                        </>
                      ) : isRejected ? (
                        <>
                          <XCircle className="h-2.5 w-2.5" /> Rejected
                        </>
                      ) : (
                        <>
                          <Clock className="h-2.5 w-2.5" /> Pending Verification
                        </>
                      )}
                    </span>
                  </div>

                  {proof.amount > 0 && (
                    <div className="text-xs font-bold text-[#1565d8] tabular-nums">
                      {formatINR(proof.amount)}
                    </div>
                  )}

                  {proof.utr_ref && (
                    <div className="text-[11px] font-mono text-slate-600 truncate">
                      UTR: {proof.utr_ref}
                    </div>
                  )}

                  {proof.note && (
                    <div className="text-[11px] text-slate-600 truncate">{proof.note}</div>
                  )}

                  {proof.admin_note && (
                    <div className="text-[11px] text-slate-700 bg-white border border-slate-200 rounded px-2 py-1 mt-1">
                      Team: {proof.admin_note}
                    </div>
                  )}

                  <div className="text-[10px] text-slate-400">
                    {new Date(proof.submitted_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setPreviewUrl(null)}
          >
            <div
              className="relative max-w-2xl w-full rounded-2xl bg-white p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="absolute top-2 right-2 z-10 h-8 w-8 rounded-lg bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={previewUrl}
                alt="Payment screenshot"
                className="max-h-[78vh] w-full rounded-xl object-contain bg-slate-950"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
