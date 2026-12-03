import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  adminDelete,
  adminListAllPayments,
  adminListReferrals,
  adminListReferrers,
  adminUpsert,
} from "@/lib/admin.functions";
import { extractPortalData, packPortalNotes, type ClientReferralSnapshot } from "@/lib/portal-meta";
import {
  computeReferralStats,
  normalizeReferralRow,
  packReferralAdminNotes,
  REFERRAL_STATUS_LABEL,
  REFERRAL_STATUSES,
  type NormalizedReferral,
  type ReferralNoteItem,
} from "@/lib/referral-meta";
import { toast } from "sonner";
import {
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  Download,
  Gift,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  ConfirmDialog,
  EmptyState,
  FilterPill,
  IconBtn,
  MetricCard,
  Modal,
  SectionToolbar,
  StatusBadge,
} from "@/components/admin/AdminUI";

export function ReferralsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const listReferrals = useServerFn(adminListReferrals);
  const listReferrers = useServerFn(adminListReferrers);
  const listPayments = useServerFn(adminListAllPayments);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);

  const { data: rawReferrals } = useQuery({
    queryKey: ["admin-referrals"],
    queryFn: () => listReferrals({ data: { password } }),
  });
  const { data: referrers } = useQuery({
    queryKey: ["admin-referrers"],
    queryFn: () => listReferrers({ data: { password } }),
  });
  const { data: payments } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => listPayments({ data: { password } }),
  });

  const [selectedRef, setSelectedRef] = useState<NormalizedReferral | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [clientFilter, setClientFilter] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");

  async function syncPortalSnapshots(nextRows: NormalizedReferral[], targetCode: string) {
    const codeUpper = targetCode.trim().toUpperCase();
    if (!codeUpper) return;
    const paymentRow = ((payments ?? []) as Record<string, unknown>[]).find((p) => {
      const meta = extractPortalData(p);
      return meta.referralCode.toUpperCase() === codeUpper;
    });
    if (!paymentRow) return;

    const meta = extractPortalData(paymentRow);
    const snapshots: ClientReferralSnapshot[] = nextRows
      .filter((r) => r.referral_code.toUpperCase() === codeUpper)
      .map((r) => ({
        id: r.id,
        enquiry_id: r.enquiry_id,
        referral_code: r.referral_code,
        business_name: r.business_name,
        contact_person: r.contact_person,
        interested_services: r.interested_services,
        status: r.status,
        assigned_to: r.assigned_to,
        created_at: r.created_at,
        updated_at: r.updated_at,
      }));

    try {
      await upsert({
        data: {
          password,
          table: "payments",
          row: {
            id: paymentRow.id,
            dashboard_notes: packPortalNotes(meta.visibleNotes, {
              portal_uid: meta.portalUid,
              client_phones: meta.clientPhones,
              referral_code: meta.referralCode,
              referral_created_at: meta.referralCreatedAt,
              referral_snapshots: snapshots,
              journey_stages: meta.journeyStages,
              payment_proofs: meta.paymentProofs,
              proofs_reset_at: meta.proofsResetAt ?? undefined,
              welcome_new_mode: meta.welcomeNewMode,
              upi_qr_url: meta.upiQrUrl || undefined,
            }),
          },
        },
      });
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    } catch {
      /* ignore silent snapshot sync error */
    }
  }

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "referrals", row } }),
    onSuccess: async (_res, vars) => {
      toast.success("Referral updated");
      const updatedId = String(vars.id ?? "");
      const target = rows.find((r) => r.id === updatedId);
      setSelectedRef(null);
      await qc.invalidateQueries({ queryKey: ["admin-referrals"] });
      if (target) {
        const nextList = rows.map((r) =>
          r.id === updatedId
            ? {
                ...r,
                status: String(vars.status ?? r.status),
                assigned_to: String(vars.assigned_to ?? r.assigned_to),
                updated_at: new Date().toISOString(),
              }
            : r,
        );
        await syncPortalSnapshots(nextList, target.referral_code);
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "referrals", id } }),
    onSuccess: async (_res, deletedId) => {
      toast.success("Referral deleted");
      const target = rows.find((r) => r.id === deletedId);
      setDeletingId(null);
      await qc.invalidateQueries({ queryKey: ["admin-referrals"] });
      if (target) {
        await syncPortalSnapshots(
          rows.filter((r) => r.id !== deletedId),
          target.referral_code,
        );
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const clientMap = useMemo(() => {
    const map = new Map<string, { name: string; code: string }>();
    for (const p of (payments ?? []) as Record<string, unknown>[]) {
      const meta = extractPortalData(p);
      map.set(meta.referralCode.toUpperCase(), {
        name: String(p.title ?? "Client Portal"),
        code: meta.referralCode,
      });
    }
    for (const r of (referrers ?? []) as Record<string, unknown>[]) {
      const code = String(r.code ?? "").toUpperCase();
      if (code && !map.has(code)) {
        map.set(code, { name: String(r.full_name ?? "Partner"), code });
      }
    }
    return map;
  }, [payments, referrers]);

  const rows: NormalizedReferral[] = useMemo(() => {
    return ((rawReferrals ?? []) as Record<string, unknown>[]).map((raw) => {
      const norm = normalizeReferralRow(raw);
      if (!norm.referrer_client_name && norm.referral_code) {
        const hit = clientMap.get(norm.referral_code.toUpperCase());
        if (hit) norm.referrer_client_name = hit.name;
      }
      return norm;
    });
  }, [rawReferrals, clientMap]);

  const stats = useMemo(() => computeReferralStats(rows), [rows]);

  // Keep client portal referral snapshots synced when admin views referrals
  const lastSyncedRef = useRef("");
  useEffect(() => {
    if (!rawReferrals || !payments) return;
    const sig = rows.map((r) => `${r.id}:${r.status}:${r.assigned_to}`).join("|");
    if (!sig || sig === lastSyncedRef.current) return;
    lastSyncedRef.current = sig;

    const codes = Array.from(
      new Set(rows.map((r) => r.referral_code.trim().toUpperCase()).filter(Boolean)),
    );
    for (const c of codes) {
      const paymentRow = (payments as Record<string, unknown>[]).find(
        (p) => extractPortalData(p).referralCode.toUpperCase() === c,
      );
      if (!paymentRow) continue;
      const meta = extractPortalData(paymentRow);
      const nextSnaps = rows
        .filter((r) => r.referral_code.toUpperCase() === c)
        .map((r) => ({
          id: r.id,
          enquiry_id: r.enquiry_id,
          referral_code: r.referral_code,
          business_name: r.business_name,
          contact_person: r.contact_person,
          interested_services: r.interested_services,
          status: r.status,
          assigned_to: r.assigned_to,
          created_at: r.created_at,
          updated_at: r.updated_at,
        }));
      if (JSON.stringify(meta.referralSnapshots) !== JSON.stringify(nextSnaps)) {
        void syncPortalSnapshots(rows, c);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawReferrals, payments]);

  // Monthly performance data for Recharts
  const monthlyData = useMemo(() => {
    const buckets = new Map<string, { month: string; total: number; converted: number }>();
    for (const r of rows) {
      const d = new Date(r.created_at);
      if (isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      const cur = buckets.get(key) ?? { month: label, total: 0, converted: 0 };
      cur.total++;
      if (r.status === "converted") cur.converted++;
      buckets.set(key, cur);
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, v]) => v);
  }, [rows]);

  // Top Referring Clients leaderboard
  const clientLeaderboard = useMemo(() => {
    const agg = new Map<
      string,
      { code: string; name: string; total: number; qualified: number; converted: number }
    >();
    for (const r of rows) {
      const code = (r.referral_code || "DIRECT").toUpperCase();
      const name = r.referrer_client_name || clientMap.get(code)?.name || code;
      const cur = agg.get(code) ?? { code, name, total: 0, qualified: 0, converted: 0 };
      cur.total++;
      if (["qualified", "proposal_sent", "converted"].includes(r.status)) cur.qualified++;
      if (r.status === "converted") cur.converted++;
      agg.set(code, cur);
    }
    return Array.from(agg.values()).sort((a, b) => b.total - a.total);
  }, [rows, clientMap]);

  const filtered = rows.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const matchesClient =
      clientFilter === "all" || r.referral_code.toUpperCase() === clientFilter.toUpperCase();

    const createdMs = new Date(r.created_at).getTime();
    const afterFrom = !fromDate || createdMs >= new Date(fromDate).getTime();
    const beforeTo = !toDate || createdMs <= new Date(`${toDate}T23:59:59`).getTime();

    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.business_name.toLowerCase().includes(q) ||
      r.contact_person.toLowerCase().includes(q) ||
      r.mobile_number.toLowerCase().includes(q) ||
      r.whatsapp_number.toLowerCase().includes(q) ||
      r.referral_code.toLowerCase().includes(q) ||
      r.enquiry_id.toLowerCase().includes(q);

    return matchesStatus && matchesClient && afterFrom && beforeTo && matchesSearch;
  });

  function exportCsv() {
    const headers = [
      "Enquiry ID",
      "Business Name",
      "Category",
      "Contact Person",
      "Mobile",
      "WhatsApp",
      "Email",
      "City",
      "State",
      "Services",
      "Budget",
      "Preferred Contact",
      "Referral Code",
      "Referring Client",
      "Status",
      "Assigned To",
      "Project Value",
      "Reward",
      "Created At",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(","),
      ...filtered.map((r) =>
        [
          r.enquiry_id,
          r.business_name,
          r.business_category,
          r.contact_person,
          r.mobile_number,
          r.whatsapp_number,
          r.email,
          r.city,
          r.state,
          r.interested_services.join("; "),
          r.expected_budget,
          r.preferred_contact_method,
          r.referral_code,
          r.referrer_client_name,
          REFERRAL_STATUS_LABEL[r.status] ?? r.status,
          r.assigned_to,
          r.project_value,
          r.reward_amount,
          new Date(r.created_at).toISOString(),
        ]
          .map(esc)
          .join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dcw-referrals-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} referrals to CSV`);
  }

  return (
    <div className="space-y-6">
      <SectionToolbar
        title="Referral Management & Analytics"
        subtitle="Track client referrals, assign team members, update conversion statuses, and export reports"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search business, mobile, or code..."
        action={
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" /> Export CSV ({filtered.length})
          </button>
        }
        filters={
          <>
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              count={rows.length}
            >
              All
            </FilterPill>
            {REFERRAL_STATUSES.map((s) => (
              <FilterPill
                key={s}
                active={statusFilter === s}
                onClick={() => setStatusFilter(s)}
                count={rows.filter((r) => r.status === s).length}
              >
                {REFERRAL_STATUS_LABEL[s]}
              </FilterPill>
            ))}
          </>
        }
      />

      {/* Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Total Referrals"
          value={String(stats.total)}
          hint={`${stats.newCount} new · ${stats.pending} pending`}
          icon={Gift}
          tone="blue"
        />
        <MetricCard
          label="Qualified Leads"
          value={String(stats.qualified)}
          hint={`${stats.contacted} contacted`}
          icon={UserCheck}
          tone="violet"
        />
        <MetricCard
          label="Converted Businesses"
          value={String(stats.converted)}
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          label="Conversion Rate"
          value={`${stats.conversionRate}%`}
          hint={`${clientLeaderboard.length} active referrers`}
          icon={TrendingUp}
          tone="amber"
        />
      </div>

      {/* Charts + Top Referring Clients */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">Monthly Referral Performance</h3>
            </div>
            <span className="text-[11px] text-slate-400">Total vs Converted</span>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              Chart will populate as referrals are submitted.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="total" name="Referrals" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="converted" name="Converted" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-slate-900">Top Referring Clients</h3>
          </div>
          {clientLeaderboard.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              No client referral activity yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
              {clientLeaderboard.map((c) => {
                const rate = c.total > 0 ? Math.round((c.converted / c.total) * 100) : 0;
                return (
                  <div
                    key={c.code}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{c.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{c.code}</div>
                    </div>
                    <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                      <span className="text-slate-600">{c.total} refs</span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                        {c.converted} won ({rate}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Referring Client & Date Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Client:</span>
          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All referring clients</option>
            {Array.from(clientMap.values()).map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">From:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">To:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          />
        </div>
        {(clientFilter !== "all" || fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              setClientFilter("all");
              setFromDate("");
              setToDate("");
            }}
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Referrals List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Gift}
          title={rows.length === 0 ? "No referrals yet" : "No matching referrals"}
          description="Referrals submitted through client referral links will appear here."
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-medium text-slate-600">
                      {row.enquiry_id}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {row.business_name || row.contact_person}
                    </h3>
                    <StatusBadge
                      status={row.status}
                      labelOverride={REFERRAL_STATUS_LABEL[row.status] ?? row.status}
                    />
                    {row.otp_verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                        <ShieldCheck className="h-3 w-3" /> OTP Verified
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>Contact: {row.contact_person}</span>
                    {row.mobile_number && (
                      <span className="tabular-nums">Mobile: {row.mobile_number}</span>
                    )}
                    {row.email && <span>{row.email}</span>}
                    {(row.city || row.state) && (
                      <span>{[row.city, row.state].filter(Boolean).join(", ")}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>
                      Referred by{" "}
                      <strong className="text-slate-700">
                        {row.referrer_client_name || "Partner"}
                      </strong>{" "}
                      (<span className="font-mono text-blue-600">{row.referral_code || "—"}</span>)
                    </span>
                    <span className="tabular-nums">
                      {new Date(row.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    {row.assigned_to && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        Assigned: {row.assigned_to}
                      </span>
                    )}
                  </div>

                  {row.interested_services.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {row.interested_services.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {row.whatsapp_number && (
                    <a
                      href={`https://wa.me/${row.whatsapp_number.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Message on WhatsApp"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <IconBtn onClick={() => setSelectedRef(row)} title="View & manage referral">
                    <Pencil className="w-3.5 h-3.5" />
                  </IconBtn>
                  <IconBtn
                    onClick={() => setDeletingId(row.id)}
                    title="Delete referral"
                    variant="danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconBtn>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedRef && (
        <ReferralDetailModal
          referral={selectedRef}
          saving={save.isPending}
          onClose={() => setSelectedRef(null)}
          onSave={(payload) => save.mutate(payload)}
        />
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete referral?"
        description="This referral record and its internal notes will be permanently removed."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}

function ReferralDetailModal({
  referral,
  saving,
  onClose,
  onSave,
}: {
  referral: NormalizedReferral;
  saving: boolean;
  onClose: () => void;
  onSave: (row: Record<string, unknown>) => void;
}) {
  const [status, setStatus] = useState(referral.status);
  const [assignedTo, setAssignedTo] = useState(referral.assigned_to);
  const [projectValue, setProjectValue] = useState(referral.project_value);
  const [rewardAmount, setRewardAmount] = useState(referral.reward_amount);
  const [notes, setNotes] = useState<ReferralNoteItem[]>(referral.notes);
  const [newNote, setNewNote] = useState("");

  function addNote() {
    if (!newNote.trim()) return;
    const item: ReferralNoteItem = {
      id: Math.random().toString(36).slice(2, 10),
      admin_id: "Admin",
      note: newNote.trim(),
      created_at: new Date().toISOString(),
    };
    setNotes([item, ...notes]);
    setNewNote("");
  }

  function handleSave() {
    const packed = packReferralAdminNotes({
      enquiry_id: referral.enquiry_id,
      referrer_client_id: referral.referrer_client_id ?? undefined,
      referrer_client_name: referral.referrer_client_name,
      business_category: referral.business_category,
      contact_person: referral.contact_person,
      mobile_number: referral.mobile_number,
      whatsapp_number: referral.whatsapp_number,
      city: referral.city,
      state: referral.state,
      preferred_contact_method: referral.preferred_contact_method,
      referral_link: referral.referral_link,
      landing_page_url: referral.landing_page_url,
      assigned_to: assignedTo.trim(),
      otp_verified: referral.otp_verified,
      notes,
      plain_note: referral.plain_note,
    });

    onSave({
      id: referral.id,
      status,
      assigned_to: assignedTo.trim(),
      project_value: Number(projectValue) || 0,
      reward_amount: Number(rewardAmount) || 0,
      admin_notes: packed,
    });
  }

  return (
    <Modal
      title={`${referral.business_name || referral.contact_person} · ${referral.enquiry_id}`}
      subtitle={`Referred by ${referral.referrer_client_name || "Partner"} (${referral.referral_code})`}
      size="xl"
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Complete Business Details */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 grid sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-blue-600" /> Business Details
            </div>
            <p>
              <span className="text-slate-500">Business:</span>{" "}
              <strong className="text-slate-800">{referral.business_name || "—"}</strong>
            </p>
            <p>
              <span className="text-slate-500">Category:</span> {referral.business_category || "—"}
            </p>
            <p className="flex items-center gap-1">
              <Users className="h-3 w-3 text-slate-400" /> {referral.contact_person}
            </p>
            <p className="flex items-center gap-1">
              <MapPin className="h-3 w-3 text-slate-400" />{" "}
              {[referral.city, referral.state].filter(Boolean).join(", ") || "—"}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-emerald-600" /> Contact &amp; Scope
            </div>
            <p className="tabular-nums">
              <span className="text-slate-500">Mobile:</span> {referral.mobile_number || "—"}
            </p>
            <p className="tabular-nums">
              <span className="text-slate-500">WhatsApp:</span> {referral.whatsapp_number || "—"}
            </p>
            <p className="flex items-center gap-1">
              <Mail className="h-3 w-3 text-slate-400" /> {referral.email || "—"}
            </p>
            <p>
              <span className="text-slate-500">Preferred:</span>{" "}
              {referral.preferred_contact_method || "WhatsApp"} · Budget:{" "}
              {referral.expected_budget || "—"}
            </p>
          </div>
          {referral.requirements && (
            <div className="sm:col-span-2 pt-2 border-t border-slate-200/70">
              <div className="text-slate-500 mb-1">Requirements:</div>
              <p className="text-slate-800 whitespace-pre-line">{referral.requirements}</p>
            </div>
          )}
        </div>

        {/* Status + Team Member + Values */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-700">Referral Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {REFERRAL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {REFERRAL_STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Assign Team Member</label>
            <input
              type="text"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="e.g. Devesh, Sales Lead"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Project Value (₹)</label>
            <input
              type="number"
              value={projectValue}
              onChange={(e) => setProjectValue(Number(e.target.value) || 0)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Referral Reward (₹)</label>
            <input
              type="number"
              value={rewardAmount}
              onChange={(e) => setRewardAmount(Number(e.target.value) || 0)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Internal Notes Timeline */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-900">Internal Notes</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Add an internal follow-up note..."
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={addNote}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-blue-600 transition"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {notes.length === 0 ? (
            <p className="text-xs text-slate-400">No internal notes yet.</p>
          ) : (
            <ul className="space-y-2 max-h-40 overflow-y-auto">
              {notes.map((n) => (
                <li
                  key={n.id}
                  className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold text-slate-600">{n.admin_id}</span>
                    <span className="tabular-nums">
                      {new Date(n.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{n.note}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-5 text-xs font-medium text-white hover:bg-blue-700 transition disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save updates"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
