import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import type { WithdrawalMethod } from "@/lib/portal-meta";
import { submitWithdrawalRequest } from "@/lib/withdrawal.functions";

function maskUpiPreview(upiId: string): string {
  const clean = upiId.trim();
  const [user, handle] = clean.split("@");
  if (!user || !handle) return clean;
  return `${user.slice(0, Math.min(2, user.length))}****@${handle}`;
}

function maskBankPreview(acct: string, ifsc: string): string {
  const digits = acct.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  return `${"•".repeat(Math.max(4, digits.length - 4))}${last4} · ${ifsc.trim().toUpperCase()}`;
}

export function RedeemWithdrawalModal({
  open,
  portalUid,
  availableBalance,
  registeredMobile,
  defaultName,
  onClose,
  onSuccess,
}: {
  open: boolean;
  portalUid: string;
  availableBalance: number;
  registeredMobile: string;
  defaultName: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const submitFn = useServerFn(submitWithdrawalRequest);

  const [step, setStep] = useState<"form" | "confirm">("form");
  const [amountStr, setAmountStr] = useState<string>(
    availableBalance >= 100 ? String(Math.floor(availableBalance)) : "100",
  );
  const [method, setMethod] = useState<WithdrawalMethod>("UPI");

  // UPI fields
  const [fullName, setFullName] = useState(defaultName);
  const [mobileNumber, setMobileNumber] = useState(registeredMobile);
  const [upiId, setUpiId] = useState("");

  // Bank Transfer fields
  const [accountHolderName, setAccountHolderName] = useState(defaultName);
  const [accountNumber, setAccountNumber] = useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [bankName, setBankName] = useState("");

  const [confirmed, setConfirmed] = useState(false);

  const amount = Math.floor(Number(amountStr) || 0);
  const remainingAfter = Math.max(0, availableBalance - amount);

  const mut = useMutation({
    mutationFn: () =>
      submitFn({
        data: {
          portalUid,
          amount,
          paymentMethod: method,
          confirmed,
          ...(method === "UPI"
            ? {
                upiDetails: {
                  fullName: fullName.trim(),
                  mobileNumber: mobileNumber.trim(),
                  upiId: upiId.trim(),
                },
              }
            : {
                bankDetails: {
                  accountHolderName: accountHolderName.trim(),
                  accountNumber: accountNumber.replace(/\s+/g, ""),
                  confirmAccountNumber: confirmAccountNumber.replace(/\s+/g, ""),
                  ifscCode: ifscCode.trim().toUpperCase(),
                  bankName: bankName.trim(),
                },
              }),
        },
      }),
    onSuccess: (res) => {
      toast.success(`Withdrawal request ${res.request.request_id} submitted!`);
      onSuccess();
      onClose();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not submit withdrawal request");
    },
  });

  function handleContinueToConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!Number.isFinite(amount) || amount < 100) {
      toast.error("Minimum withdrawal amount is ₹100.");
      return;
    }
    if (amount > availableBalance) {
      toast.error("Withdrawal amount cannot exceed your available balance.");
      return;
    }

    if (method === "UPI") {
      if (!fullName.trim()) {
        toast.error("Please enter your full name.");
        return;
      }
      if (mobileNumber.replace(/\D/g, "").length < 7) {
        toast.error("Please enter a valid registered mobile number.");
        return;
      }
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId.trim())) {
        toast.error("Please enter a valid UPI ID (e.g. name@bank).");
        return;
      }
    } else {
      const acct = accountNumber.replace(/\s+/g, "");
      const confirmAcct = confirmAccountNumber.replace(/\s+/g, "");
      const ifsc = ifscCode.trim().toUpperCase();
      if (!accountHolderName.trim()) {
        toast.error("Please enter account holder name.");
        return;
      }
      if (!/^\d{9,18}$/.test(acct)) {
        toast.error("Please enter a valid bank account number (9-18 digits).");
        return;
      }
      if (acct !== confirmAcct) {
        toast.error("Account number and confirm account number do not match.");
        return;
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
        toast.error("Please enter a valid 11-character IFSC code.");
        return;
      }
      if (!bankName.trim()) {
        toast.error("Please enter your bank name.");
        return;
      }
    }

    setConfirmed(false);
    setStep("confirm");
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-[#005E46]/10 text-[#005E46] flex items-center justify-center">
                  <Wallet className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#071B36]">
                    {step === "form" ? "Redeem Referral Balance" : "Confirm Withdrawal"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Minimum withdrawal: ₹100 · Processed manually after verification
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 flex items-center justify-center transition"
                aria-label="Close withdrawal modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {step === "form" ? (
              <form onSubmit={handleContinueToConfirm} className="p-5 space-y-4">
                {/* Available Balance Summary */}
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-medium text-emerald-800">
                      Available Referral Balance
                    </div>
                    <div className="text-xl font-bold text-[#005E46] tabular-nums">
                      ₹{availableBalance.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <span className="rounded-full bg-white border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-[#005E46]">
                    Min ₹100
                  </span>
                </div>

                {/* Amount */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#071B36]">
                      Withdrawal Amount (₹)
                    </label>
                    <button
                      type="button"
                      onClick={() => setAmountStr(String(Math.floor(availableBalance)))}
                      className="text-[11px] font-semibold text-[#005E46] hover:underline"
                    >
                      Use Max (₹{Math.floor(availableBalance).toLocaleString("en-IN")})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={100}
                    max={availableBalance}
                    step={1}
                    required
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#071B36] tabular-nums focus:border-[#005E46] focus:outline-none focus:ring-2 focus:ring-[#005E46]/15"
                    placeholder="Enter amount (min ₹100)"
                  />
                </div>

                {/* Method */}
                <div>
                  <label className="block text-xs font-semibold text-[#071B36] mb-1.5">
                    Payment Method
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-[#005E46] bg-[#005E46]/10 px-3.5 py-2.5 text-xs font-semibold text-[#005E46]">
                    <Smartphone className="h-4 w-4" />
                    UPI Transfer Only
                  </div>
                </div>

                {/* Payment Details */}
                {method === "UPI" ? (
                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#005E46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Registered Mobile Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums focus:border-[#005E46] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        UPI ID <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. yourname@okicici"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-[#005E46] focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Account Holder Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={accountHolderName}
                        onChange={(e) => setAccountHolderName(e.target.value)}
                        placeholder="Name as per bank account"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#005E46] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Bank Account Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="password"
                          required
                          autoComplete="off"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                          placeholder="9-18 digit account no."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-[#005E46] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Confirm Account Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          autoComplete="off"
                          value={confirmAccountNumber}
                          onChange={(e) =>
                            setConfirmAccountNumber(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="Re-enter account no."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-[#005E46] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          IFSC Code <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={11}
                          value={ifscCode}
                          onChange={(e) =>
                            setIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
                          }
                          placeholder="e.g. HDFC0001234"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono uppercase text-slate-900 focus:border-[#005E46] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Bank Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="e.g. HDFC Bank"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#005E46] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#005E46] shrink-0" />
                  <span>We never collect UPI PIN, OTP, ATM PIN, CVV, or banking passwords.</span>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#005E46] px-5 text-xs font-semibold text-white hover:bg-[#03563E] transition"
                  >
                    Review &amp; Confirm
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Requested Withdrawal Amount</span>
                    <span className="text-base font-bold text-[#071B36] tabular-nums">
                      ₹{amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Payment Method</span>
                    <span className="font-semibold text-slate-800">
                      {method === "UPI" ? "UPI Transfer" : "Bank Transfer"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Destination Details</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {method === "UPI"
                        ? maskUpiPreview(upiId)
                        : maskBankPreview(accountNumber, ifscCode)}
                    </span>
                  </div>
                  <div className="border-t border-slate-200/80 pt-2.5 flex items-center justify-between">
                    <span className="text-slate-500">Available Balance After Redemption</span>
                    <span className="font-bold text-[#005E46] tabular-nums">
                      ₹{remainingAfter.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#005E46] rounded shrink-0"
                  />
                  <span>I confirm that the payment details provided are correct.</span>
                </label>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep("form")}
                    disabled={mut.isPending}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    type="button"
                    disabled={!confirmed || mut.isPending}
                    onClick={() => mut.mutate()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#005E46] px-5 text-xs font-semibold text-white hover:bg-[#03563E] transition disabled:opacity-50"
                  >
                    {mut.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {mut.isPending ? "Submitting..." : "Submit Withdrawal Request"}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
