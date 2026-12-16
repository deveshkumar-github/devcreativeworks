import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Coins, Pencil, RefreshCw, Save, Search, Wallet, X } from "lucide-react";
import { adminListAllPayments, adminUpsert } from "@/lib/admin.functions";
import { adminListWithdrawals } from "@/lib/withdrawal.functions";
import { extractPortalData, packPortalNotes } from "@/lib/portal-meta";

export function EarningsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListAllPayments);
  const listWithdrawals = useServerFn(adminListWithdrawals);
  const upsert = useServerFn(adminUpsert);

  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [totalEarnedInput, setTotalEarnedInput] = useState("");
  const [redeemableInput, setRedeemableInput] = useState("");

  const {
    data: payments = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => list({ data: { password } }),
  });

  const { data: withdrawals = [] } = useQuery({
    queryKey: ["admin-withdrawals"],
    queryFn: () => listWithdrawals({ data: { password } }),
  });

  const saveEarnings = useMutation({
    mutationFn: async ({
      p,
      totalEarned,
      redeemableAmount,
    }: {
      p: Record<string, unknown>;
      totalEarned: number;
      redeemableAmount: number;
    }) => {
      const ex = extractPortalData(p);
      const nextNotes = packPortalNotes(ex.visibleNotes, {
        portal_uid: ex.portalUid,
        invite_code: ex.inviteCode,
        client_phones: ex.clientPhones,
        referral_code: ex.referralCode,
        referral_created_at: ex.referralCreatedAt,
        referral_snapshots: ex.referralSnapshots,
        referral_earnings: {
          ...ex.referralEarnings,
          total_earned_override: totalEarned,
          redeemable_amount: redeemableAmount,
        },
        referral_portal_unlocked: ex.referralPortalUnlocked,
        referral_access_requested: ex.referralAccessRequested,
        journey_stages: ex.journeyStages,
        payment_proofs: ex.paymentProofs,
        proofs_reset_at: ex.proofsResetAt ?? undefined,
        welcome_new_mode: ex.welcomeNewMode,
        upi_qr_url: ex.upiQrUrl || undefined,
      });
      await upsert({
        data: {
          password,
          table: "payments",
          row: {
            id: p.id as string,
            dashboard_notes: nextNotes,
          },
        },
      });
    },
    onSuccess: () => {
      toast.success("Client earnings updated");
      setEditingId(null);
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update earnings"),
  });

  const rows = (payments as Record<string, unknown>[]).map((p) => {
    const ex = extractPortalData(p);
    const paidWithdrawn = withdrawals
      .filter((w) => w.portal_uid === ex.portalUid && w.status === "PAID")
      .reduce((sum, w) => sum + Number(w.amount || 0), 0);
    const pendingWithdrawn = withdrawals
      .filter(
        (w) =>
          w.portal_uid === ex.portalUid && ["PENDING", "APPROVED", "PROCESSING"].includes(w.status),
      )
      .reduce((sum, w) => sum + Number(w.amount || 0), 0);
    return {
      raw: p,
      id: String(p.id ?? ""),
      title: String(p.title ?? "Untitled Client"),
      portalUid: ex.portalUid,
      referralCode: ex.referralCode,
      totalEarned: Number(ex.referralEarnings.total_earned_override || 0),
      redeemableAmount: Number(ex.referralEarnings.redeemable_amount || 0),
      paidWithdrawn,
      pendingWithdrawn,
    };
  });

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.title.toLowerCase().includes(q) ||
      r.referralCode.toLowerCase().includes(q) ||
      r.portalUid.toLowerCase().includes(q)
    );
  });

  const totalEarnedAll = rows.reduce((s, r) => s + r.totalEarned, 0);
  const totalRedeemableAll = rows.reduce((s, r) => s + r.redeemableAmount, 0);
  const totalPaidAll = rows.reduce((s, r) => s + r.paidWithdrawn, 0);
  const totalPendingAll = rows.reduce((s, r) => s + r.pendingWithdrawn, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Referral Earnings</h2>
          <p className="text-sm text-slate-500">
            View and manage referral earnings and redeemable balances across all client portals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Referral Earnings</span>
            <Coins className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            ₹{totalEarnedAll.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Redeemable</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            ₹{totalRedeemableAll.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Pending Withdrawals</div>
          <div className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">
            ₹{totalPendingAll.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Total Withdrawn (Paid)</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            ₹{totalPaidAll.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 max-w-sm">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client or referral code..."
          className="w-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-5 pr-3">Client / Portal</th>
                <th className="px-3 py-3.5">Referral Code</th>
                <th className="px-3 py-3.5">Total Earned</th>
                <th className="px-3 py-3.5">Redeemable</th>
                <th className="px-3 py-3.5">Withdrawn</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Loading earnings...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No matching client portals found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const isEditing = editingId === r.id;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="font-semibold text-slate-900">{r.title}</div>
                        <div className="text-[11px] font-mono text-slate-400">{r.portalUid}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="rounded-md bg-orange-50 px-2 py-0.5 text-xs font-mono font-semibold text-orange-700 ring-1 ring-inset ring-orange-200/70">
                          {r.referralCode}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            value={totalEarnedInput}
                            onChange={(e) => setTotalEarnedInput(e.target.value)}
                            className="h-8 w-28 rounded-lg border border-slate-300 px-2 text-sm font-semibold text-slate-900"
                          />
                        ) : (
                          <span className="font-semibold text-slate-900">
                            ₹{r.totalEarned.toLocaleString("en-IN")}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            value={redeemableInput}
                            onChange={(e) => setRedeemableInput(e.target.value)}
                            className="h-8 w-28 rounded-lg border border-slate-300 px-2 text-sm font-semibold text-emerald-700"
                          />
                        ) : (
                          <span className="font-semibold text-emerald-700">
                            ₹{r.redeemableAmount.toLocaleString("en-IN")}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 tabular-nums text-slate-600">
                        ₹{r.paidWithdrawn.toLocaleString("en-IN")}
                        {r.pendingWithdrawn > 0 && (
                          <span className="ml-1.5 text-[11px] text-amber-600">
                            (+₹{r.pendingWithdrawn.toLocaleString("en-IN")} pending)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={saveEarnings.isPending}
                              onClick={() =>
                                saveEarnings.mutate({
                                  p: r.raw,
                                  totalEarned: Math.max(0, Number(totalEarnedInput) || 0),
                                  redeemableAmount: Math.max(0, Number(redeemableInput) || 0),
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                            >
                              <Save className="h-3.5 w-3.5" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(r.id);
                              setTotalEarnedInput(String(r.totalEarned));
                              setRedeemableInput(String(r.redeemableAmount));
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
