import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Receipt,
  Save,
  XCircle,
} from "lucide-react";
import { adminListContacts, adminUpsert } from "@/lib/admin.functions";
import {
  extractPortalData,
  packPortalNotes,
  type PaymentProof,
  type PaymentProofStatus,
} from "@/lib/portal-meta";
import type { Installment } from "@/components/portal/portal-types";
import { PrimaryButton, TextInput } from "@/components/admin/AdminUI";

const CONTACT_PROOF_PREFIX = "__dcw_payment_proof__";

export function PaymentProofsManager({
  paymentRow,
  password,
  onClose,
}: {
  paymentRow: Record<string, unknown>;
  password: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const listContacts = useServerFn(adminListContacts);
  const upsert = useServerFn(adminUpsert);

  const extracted = extractPortalData(paymentRow);
  const paymentId = String(paymentRow.id || "");
  const initialInsts = useMemo(
    () =>
      Array.isArray(paymentRow.installments) ? (paymentRow.installments as Installment[]) : [],
    [paymentRow.installments],
  );

  const { data: contactsData } = useQuery({
    queryKey: ["admin-contacts-proofs"],
    queryFn: () => listContacts({ data: { password } }),
  });

  const mergedInitial = useMemo(() => {
    const byId = new Map<string, PaymentProof>();
    for (const c of (contactsData ?? []) as Array<Record<string, unknown>>) {
      const details = typeof c.project_details === "string" ? c.project_details : "";
      if (!details.startsWith(CONTACT_PROOF_PREFIX)) continue;
      try {
        const parsed = JSON.parse(details.slice(CONTACT_PROOF_PREFIX.length)) as {
          portal_uid?: string;
          payment_id?: string;
          proof?: PaymentProof;
        };
        if (
          parsed.proof &&
          (parsed.payment_id === paymentId || parsed.portal_uid === extracted.portalUid)
        ) {
          byId.set(parsed.proof.id, parsed.proof);
        }
      } catch {
        /* ignore malformed fallback entry */
      }
    }
    // Embedded / table proofs override fallback copies
    for (const p of extracted.paymentProofs) {
      byId.set(p.id, p);
    }
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime(),
    );
  }, [contactsData, extracted.paymentProofs, extracted.portalUid, paymentId]);

  const [edits, setEdits] = useState<
    Record<string, { status?: PaymentProofStatus; admin_note?: string; markPaid?: boolean }>
  >({});

  const effectiveProofs = useMemo(
    () =>
      mergedInitial.map((p) => {
        const patch = edits[p.id];
        if (!patch) return p;
        const nextStatus = patch.status ?? p.status;
        return {
          ...p,
          status: nextStatus,
          admin_note: patch.admin_note ?? p.admin_note,
          verified_at: nextStatus === "verified" ? p.verified_at || new Date().toISOString() : null,
        };
      }),
    [mergedInitial, edits],
  );

  const save = useMutation({
    mutationFn: async () => {
      const nowIso = new Date().toISOString();
      let nextInsts = [...initialInsts];

      for (const proof of effectiveProofs) {
        const shouldMarkPaid =
          edits[proof.id]?.markPaid ||
          (proof.status === "verified" && edits[proof.id]?.status === "verified");
        if (!shouldMarkPaid) continue;
        nextInsts = nextInsts.map((inst) => {
          const matchById = proof.installment_id && inst.id === proof.installment_id;
          const matchByLabel =
            !proof.installment_id &&
            inst.label.trim().toLowerCase() === proof.installment_label.trim().toLowerCase();
          if ((matchById || matchByLabel) && !inst.paid) {
            return { ...inst, paid: true, paid_at: nowIso };
          }
          return inst;
        });
      }

      const nextNotes = packPortalNotes(extracted.visibleNotes, {
        portal_uid: extracted.portalUid,
        invite_code: extracted.inviteCode,
        client_phones: extracted.clientPhones,
        referral_code: extracted.referralCode,
        referral_created_at: extracted.referralCreatedAt,
        referral_snapshots: extracted.referralSnapshots,
        journey_stages: extracted.journeyStages,
        payment_proofs: effectiveProofs,
      });

      return upsert({
        data: {
          password,
          table: "payments",
          row: {
            id: paymentId,
            installments: nextInsts,
            payment_proofs: effectiveProofs,
            dashboard_notes: nextNotes,
          },
        },
      });
    },
    onSuccess: () => {
      toast.success("Payment screenshots updated");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {effectiveProofs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-400">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div className="text-sm font-semibold text-slate-800">
            No payment screenshots submitted yet
          </div>
          <p className="text-xs text-slate-500">
            When the client uploads a UPI or transfer screenshot in their portal, it will appear
            here for verification.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {effectiveProofs.map((proof) => {
            const patch = edits[proof.id] || {};
            const isVerified = proof.status === "verified";
            const isRejected = proof.status === "rejected";
            return (
              <div
                key={proof.id}
                className={`rounded-xl border p-4 space-y-3 ${
                  isVerified
                    ? "border-emerald-200 bg-emerald-50/25"
                    : isRejected
                      ? "border-red-200 bg-red-50/25"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <a
                    href={proof.screenshot_url}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative h-36 w-full sm:w-44 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-950/5"
                  >
                    <img
                      src={proof.screenshot_url}
                      alt={proof.installment_label}
                      className="h-full w-full object-contain group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-white">
                      <ExternalLink className="h-3 w-3" /> Open
                    </span>
                  </a>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {proof.installment_label}
                        </div>
                        <div className="text-xs font-bold text-blue-700 tabular-nums">
                          ₹{(Number(proof.amount) || 0).toLocaleString("en-IN")}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isVerified
                            ? "bg-emerald-100 text-emerald-700"
                            : isRejected
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isVerified ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </>
                        ) : isRejected ? (
                          <>
                            <XCircle className="h-3 w-3" /> Rejected
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3" /> Pending Review
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      {proof.utr_ref && <span className="font-mono">UTR: {proof.utr_ref}</span>}
                      <span>Uploaded {new Date(proof.submitted_at).toLocaleString("en-IN")}</span>
                    </div>

                    {proof.note && (
                      <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-1.5 text-xs text-slate-700">
                        Client note: {proof.note}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <TextInput
                        value={patch.admin_note ?? proof.admin_note ?? ""}
                        onChange={(v) =>
                          setEdits((prev) => ({
                            ...prev,
                            [proof.id]: { ...prev[proof.id], admin_note: v },
                          }))
                        }
                        placeholder="Optional verification note to client..."
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEdits((prev) => ({
                              ...prev,
                              [proof.id]: {
                                ...prev[proof.id],
                                status: "verified",
                                markPaid: true,
                              },
                            }))
                          }
                          className={`flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition border ${
                            isVerified
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verify &amp; Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEdits((prev) => ({
                              ...prev,
                              [proof.id]: {
                                ...prev[proof.id],
                                status: "rejected",
                                markPaid: false,
                              },
                            }))
                          }
                          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition border ${
                            isRejected
                              ? "border-red-600 bg-red-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-red-50 hover:text-red-600"
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Receipt className="h-3.5 w-3.5" />
          Verifying automatically marks matching unpaid milestones as Paid when saved.
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={save.isPending}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Close
          </button>
          {effectiveProofs.length > 0 && (
            <PrimaryButton onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {save.isPending ? "Saving..." : "Save Proof Decisions"}
            </PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
}
