import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Banknote,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  adminDeleteWithdrawal,
  adminGetWithdrawalDetail,
  adminListWithdrawals,
  adminUpdateWithdrawalStatus,
  type AdminWithdrawalAction,
  type AdminWithdrawalRow,
} from "@/lib/withdrawal.functions";
import type { WithdrawalStatus } from "@/lib/portal-meta";
import { ImageUpload } from "@/components/admin/ImageUpload";
import {
  ConfirmDialog,
  CopyBtn,
  EmptyState,
  FilterPill,
  IconBtn,
  MetricCard,
  Modal,
  SectionToolbar,
} from "@/components/admin/AdminUI";

const STATUS_STYLE: Record<WithdrawalStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  APPROVED: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
  PROCESSING: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20",
  PAID: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  REJECTED: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
};

export function WithdrawalsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const listFn = useServerFn(adminListWithdrawals);
  const detailFn = useServerFn(adminGetWithdrawalDetail);
  const updateFn = useServerFn(adminUpdateWithdrawalStatus);
  const deleteFn = useServerFn(adminDeleteWithdrawal);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | WithdrawalStatus>("all");
  const [deletingRow, setDeletingRow] = useState<AdminWithdrawalRow | null>(null);

  // View Details Modal state (decrypts full payment details on demand)
  const [detailTarget, setDetailTarget] = useState<AdminWithdrawalRow | null>(null);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Paid / Reject action modal state
  const [actionModal, setActionModal] = useState<{
    row: AdminWithdrawalRow;
    action: "PAID" | "REJECT";
  } | null>(null);
  const [utrInput, setUtrInput] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [reasonInput, setReasonInput] = useState("");

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["admin-withdrawals"],
    queryFn: () => listFn({ data: { password } }),
  });

  const actionMut = useMutation({
    mutationFn: (vars: {
      row: AdminWithdrawalRow;
      action: AdminWithdrawalAction;
      utrNumber?: string;
      paymentScreenshotUrl?: string;
      rejectionReason?: string;
    }) =>
      updateFn({
        data: {
          password,
          portalId: vars.row.portal_id,
          requestId: vars.row.id,
          action: vars.action,
          utrNumber: vars.utrNumber,
          paymentScreenshotUrl: vars.paymentScreenshotUrl,
          rejectionReason: vars.rejectionReason,
          fallbackContactId: vars.row.fallback_contact_id,
        },
      }),
    onSuccess: (_res, vars) => {
      toast.success(`Withdrawal ${vars.row.request_id} updated (${vars.action})`);
      setActionModal(null);
      setUtrInput("");
      setScreenshotUrl("");
      setReasonInput("");
      setDetailTarget(null);
      qc.invalidateQueries({ queryKey: ["admin-withdrawals"] });
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      qc.invalidateQueries({ queryKey: ["portal-wallet"] });
      qc.invalidateQueries({ queryKey: ["portal-referrals"] });
    },
    onError: (err: Error) => toast.error(err.message || "Failed to update withdrawal"),
  });

  const deleteMut = useMutation({
    mutationFn: (row: AdminWithdrawalRow) =>
      deleteFn({
        data: {
          password,
          portalId: row.portal_id,
          requestId: row.id,
          fallbackContactId: row.fallback_contact_id,
        },
      }),
    onSuccess: () => {
      toast.success("Withdrawal request deleted");
      setDeletingRow(null);
      qc.invalidateQueries({ queryKey: ["admin-withdrawals"] });
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      qc.invalidateQueries({ queryKey: ["portal-wallet"] });
      qc.invalidateQueries({ queryKey: ["portal-referrals"] });
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete withdrawal"),
  });

  async function openDetails(row: AdminWithdrawalRow) {
    setDetailTarget(row);
    setDecryptedMap({});
    setLoadingDetail(true);
    try {
      const res = await detailFn({
        data: {
          password,
          portalId: row.portal_id,
          requestId: row.id,
          fallbackContactId: row.fallback_contact_id,
        },
      });
      setDecryptedMap(res.decryptedDetails ?? {});
    } catch (err) {
      toast.error((err as Error).message || "Could not decrypt payment details");
    } finally {
      setLoadingDetail(false);
    }
  }

  const pendingCount = rows.filter((r) => r.status === "PENDING").length;
  const activeCount = rows.filter((r) => ["APPROVED", "PROCESSING"].includes(r.status)).length;
  const paidTotal = rows
    .filter((r) => r.status === "PAID")
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const q = search.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (!q) return true;
    return [
      r.request_id,
      r.user_name,
      r.user_id,
      r.portal_title,
      r.mobile_number,
      r.masked_destination,
      r.utr_number ?? "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard
          label="Total Requests"
          value={String(rows.length)}
          hint="All withdrawal requests"
          icon={Banknote}
          tone="slate"
        />
        <MetricCard
          label="Pending Review"
          value={String(pendingCount)}
          hint="Awaiting admin approval"
          icon={Clock}
          tone="amber"
        />
        <MetricCard
          label="Approved / Processing"
          value={String(activeCount)}
          hint="Ready for payout"
          icon={RefreshCw}
          tone="blue"
        />
        <MetricCard
          label="Total Paid Out"
          value={`₹${paidTotal.toLocaleString("en-IN")}`}
          hint="Completed payouts"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <SectionToolbar
        title="Withdrawal Requests"
        subtitle="Review client referral payouts, verify encrypted bank/UPI details, and record UTR numbers."
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search ID, name, mobile, UTR..."
        filters={
          <>
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              count={rows.length}
            >
              All
            </FilterPill>
            {(["PENDING", "APPROVED", "PROCESSING", "PAID", "REJECTED"] as const).map((st) => (
              <FilterPill
                key={st}
                active={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                count={rows.filter((r) => r.status === st).length}
              >
                {st}
              </FilterPill>
            ))}
          </>
        }
      />

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">
          Loading withdrawal requests...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Banknote}
          title={rows.length === 0 ? "No withdrawal requests yet" : "No matching requests"}
          description={
            rows.length === 0
              ? "When clients click Redeem Now in their portal, withdrawal requests will appear here."
              : "Try adjusting your search query or status filter."
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-[#EEF8FF]/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">User &amp; ID</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Method &amp; Masked Details</th>
                  <th className="py-3 px-4">Request Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {filtered.map((row) => {
                  const isTerminal = row.status === "PAID" || row.status === "REJECTED";
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#071B36] whitespace-nowrap">
                        {row.request_id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#071B36]">{row.user_name}</div>
                        <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
                          <span className="truncate max-w-[120px]">{row.user_id}</span>
                          <CopyBtn text={row.user_id} title="Copy user ID" />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {row.mobile_number || "—"}
                      </td>
                      <td className="py-3.5 px-4 font-bold tabular-nums text-[#005E46] whitespace-nowrap">
                        ₹{Number(row.amount).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-800">
                          {row.payment_method === "UPI" ? "UPI" : "Bank Transfer"}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {row.masked_destination}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {new Date(row.requested_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[row.status]}`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <IconBtn onClick={() => openDetails(row)} title="View full details">
                            <Eye className="h-3.5 w-3.5" />
                          </IconBtn>
                          {!isTerminal && (
                            <>
                              {row.status === "PENDING" && (
                                <button
                                  type="button"
                                  disabled={actionMut.isPending}
                                  onClick={() => actionMut.mutate({ row, action: "APPROVE" })}
                                  className="h-7 rounded-md border border-sky-200 bg-sky-50 px-2 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 transition"
                                >
                                  Approve
                                </button>
                              )}
                              {(row.status === "PENDING" || row.status === "APPROVED") && (
                                <button
                                  type="button"
                                  disabled={actionMut.isPending}
                                  onClick={() => actionMut.mutate({ row, action: "PROCESSING" })}
                                  className="h-7 rounded-md border border-indigo-200 bg-indigo-50 px-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                                >
                                  Processing
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={actionMut.isPending}
                                onClick={() => {
                                  setUtrInput("");
                                  setScreenshotUrl("");
                                  setActionModal({ row, action: "PAID" });
                                }}
                                className="h-7 rounded-md bg-[#005E46] px-2.5 text-[11px] font-semibold text-white hover:bg-[#03563E] transition"
                              >
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                disabled={actionMut.isPending}
                                onClick={() => {
                                  setReasonInput("");
                                  setActionModal({ row, action: "REJECT" });
                                }}
                                className="h-7 rounded-md border border-rose-200 bg-rose-50 px-2 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {row.status !== "PENDING" && (
                            <button
                              type="button"
                              disabled={actionMut.isPending}
                              onClick={() => actionMut.mutate({ row, action: "UNDO" })}
                              title="Undo back to PENDING"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 text-[11px] font-semibold text-amber-700 hover:bg-amber-100 transition"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Undo
                            </button>
                          )}
                          <IconBtn
                            onClick={() => setDeletingRow(row)}
                            title="Delete withdrawal request"
                            variant="danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Decrypted Details & Audit Log Modal */}
      {detailTarget && (
        <Modal
          title={`Withdrawal ${detailTarget.request_id}`}
          subtitle={`${detailTarget.portal_title} · Requested ₹${Number(detailTarget.amount).toLocaleString("en-IN")}`}
          size="lg"
          onClose={() => setDetailTarget(null)}
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-[#005E46]/15 bg-[#EEF8FF]/50 p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#071B36]">
                <ShieldCheck className="h-4 w-4 text-[#005E46]" />
                Decrypted Payment Destination
              </div>
              {loadingDetail ? (
                <div className="flex items-center gap-2 text-slate-500 py-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Decrypting payment details...
                </div>
              ) : detailTarget.payment_method === "UPI" ? (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-slate-500">Full Name:</span>{" "}
                    <strong className="text-slate-900">
                      {decryptedMap.full_name || detailTarget.user_name}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Mobile:</span>{" "}
                    <strong className="text-slate-900">
                      {decryptedMap.mobile_number || detailTarget.mobile_number}
                    </strong>
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <span className="text-slate-500">UPI ID:</span>
                    <strong className="font-mono text-[#005E46]">
                      {decryptedMap.upi_id || detailTarget.masked_destination}
                    </strong>
                    {decryptedMap.upi_id && (
                      <CopyBtn text={decryptedMap.upi_id} title="Copy UPI ID" />
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-slate-500">Account Holder:</span>{" "}
                    <strong className="text-slate-900">
                      {decryptedMap.account_holder_name || detailTarget.user_name}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Bank Name:</span>{" "}
                    <strong className="text-slate-900">{decryptedMap.bank_name || "—"}</strong>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Account No:</span>
                    <strong className="font-mono text-[#005E46]">
                      {decryptedMap.account_number || detailTarget.masked_destination}
                    </strong>
                    {decryptedMap.account_number && (
                      <CopyBtn text={decryptedMap.account_number} title="Copy account number" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">IFSC:</span>
                    <strong className="font-mono text-slate-900">
                      {decryptedMap.ifsc_code || "—"}
                    </strong>
                    {decryptedMap.ifsc_code && (
                      <CopyBtn text={decryptedMap.ifsc_code} title="Copy IFSC" />
                    )}
                  </div>
                </div>
              )}
            </div>

            {detailTarget.utr_number && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>UTR / Transaction Reference:</strong>{" "}
                  <span className="font-mono">{detailTarget.utr_number}</span>
                </div>
                {detailTarget.payment_screenshot_url && (
                  <a
                    href={detailTarget.payment_screenshot_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#005E46] hover:underline"
                  >
                    View Payment Screenshot
                  </a>
                )}
              </div>
            )}

            {detailTarget.rejection_reason && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-900">
                <strong>Rejection Reason:</strong> {detailTarget.rejection_reason}
              </div>
            )}

            {/* Audit Log */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-800">Audit Log</div>
              <ul className="space-y-2 max-h-44 overflow-y-auto text-xs">
                {(detailTarget.audit_logs ?? []).map((entry, idx) => (
                  <li
                    key={`${entry.timestamp}-${idx}`}
                    className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 flex items-start justify-between gap-3"
                  >
                    <div>
                      <span className="font-semibold text-[#071B36]">{entry.action}</span>
                      {entry.note && <p className="text-slate-600 mt-0.5">{entry.note}</p>}
                    </div>
                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                      {new Date(entry.timestamp).toLocaleString("en-IN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Modal>
      )}

      {/* Mark Paid / Reject Confirmation Modal */}
      {actionModal && (
        <Modal
          title={
            actionModal.action === "PAID"
              ? `Mark ${actionModal.row.request_id} as Paid`
              : `Reject ${actionModal.row.request_id}`
          }
          subtitle={`Amount: ₹${Number(actionModal.row.amount).toLocaleString("en-IN")} · ${actionModal.row.user_name}`}
          onClose={() => setActionModal(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (actionModal.action === "PAID" && !utrInput.trim()) {
                toast.error("Please enter the Transaction Reference / UTR number.");
                return;
              }
              if (actionModal.action === "REJECT" && !reasonInput.trim()) {
                toast.error("Please enter a rejection reason.");
                return;
              }
              actionMut.mutate({
                row: actionModal.row,
                action: actionModal.action,
                ...(actionModal.action === "PAID"
                  ? {
                      utrNumber: utrInput.trim(),
                      paymentScreenshotUrl: screenshotUrl.trim() || undefined,
                    }
                  : { rejectionReason: reasonInput.trim() }),
              });
            }}
            className="space-y-4"
          >
            {actionModal.action === "PAID" ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Transaction Reference / UTR Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 435109827364 / UTR123456"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono focus:border-[#005E46] focus:outline-none"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Payment Screenshot{" "}
                    <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <ImageUpload
                    password={password}
                    value={screenshotUrl}
                    onChange={setScreenshotUrl}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Marking as Paid will record the completion date, update the client&apos;s
                  withdrawal history, and notify the client.
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Rejection Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="e.g. Incorrect UPI ID / IFSC mismatch"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                  autoFocus
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Rejecting will immediately release ₹
                  {Number(actionModal.row.amount).toLocaleString("en-IN")} back to the user&apos;s
                  available balance.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionMut.isPending}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white transition disabled:opacity-50 ${
                  actionModal.action === "PAID"
                    ? "bg-[#005E46] hover:bg-[#03563E]"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {actionMut.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : actionModal.action === "PAID" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
                {actionModal.action === "PAID" ? "Confirm & Mark Paid" : "Confirm Rejection"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingRow}
        title="Delete withdrawal request?"
        description={`Remove ${deletingRow?.request_id ?? ""} (${deletingRow?.user_name ?? ""})? Any active reserved balance will be released back to the client's available balance.`}
        busy={deleteMut.isPending}
        onCancel={() => setDeletingRow(null)}
        onConfirm={() => deletingRow && deleteMut.mutate(deletingRow)}
      />
    </div>
  );
}
