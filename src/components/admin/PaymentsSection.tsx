import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminDelete,
  adminListAllPayments,
  adminListReferrals,
  adminListSessions,
  adminUpsert,
} from "@/lib/admin.functions";
import { toast } from "sonner";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Lock,
  Pencil,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  Rocket,
  RotateCcw,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Unlock,
  Video,
  Wallet,
} from "lucide-react";
import { extractPortalData, generatePortalUid, packPortalNotes } from "@/lib/portal-meta";
import { normalizeJourneyStages } from "@/lib/journey-meta";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { PaymentProofsManager } from "@/components/admin/PaymentProofsModal";
import { DiscountCodesManager } from "@/components/admin/DiscountCodesModal";
import { adminListDiscountCodes } from "@/lib/discount.functions";
import {
  ConfirmDialog,
  CopyBtn,
  EmptyState,
  FieldRow,
  IconBtn,
  MetricCard,
  Modal,
  PrimaryButton,
  SaveBtn,
  SectionToolbar,
  SelectInput,
  StatusBadge,
  TextArea,
  TextInput,
} from "@/components/admin/AdminUI";

type Inst = {
  label: string;
  amount: number;
  paid?: boolean;
  paid_at?: string | null;
  due_date?: string | null;
};
type SessionSummary = {
  discussed?: string;
  decisions?: string;
  changes?: string;
  approved?: string;
  dev_actions?: string;
  client_actions?: string;
  next_session?: string;
  related?: string;
};
type MeetSessionRow = {
  id?: string;
  payment_id?: string;
  title?: string;
  scheduled_at?: string;
  duration_minutes?: number;
  agenda?: string | null;
  related_section?: string | null;
  meet_link?: string | null;
  status?: string;
  participants?: string[] | null;
  summary?: SessionSummary | null;
  client_acknowledged?: boolean;
};
type DashPage = {
  id: string;
  label: string;
  checked?: boolean;
  locked?: boolean;
  children?: DashPage[];
};
type DashNote = { title?: string; body: string; tone?: "info" | "warning" };

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

const ISKCON_TEMPLATE: DashPage[] = [
  { id: uid(), label: "Home" },
  {
    id: uid(),
    label: "About",
    children: [
      { id: uid(), label: "About ISKCON" },
      { id: uid(), label: "ISKCON Kurnool" },
      { id: uid(), label: "Our Mission" },
      { id: uid(), label: "Founder Acharya" },
    ],
  },
  {
    id: uid(),
    label: "Temple",
    children: [
      { id: uid(), label: "Temple Timings" },
      { id: uid(), label: "Sunday Program" },
      { id: uid(), label: "Upcoming Festivals" },
      { id: uid(), label: "Goshala" },
      { id: uid(), label: "Shop" },
    ],
  },
  {
    id: uid(),
    label: "Media",
    children: [
      { id: uid(), label: "Gallery" },
      { id: uid(), label: "Social Media" },
    ],
  },
  {
    id: uid(),
    label: "Activities",
    children: [
      { id: uid(), label: "Youth Program" },
      { id: uid(), label: "Prahlada Badi" },
      { id: uid(), label: "Ekadashi Vratam" },
      { id: uid(), label: "Hari Nama Sankeerthana" },
    ],
  },
  {
    id: uid(),
    label: "Courses",
    children: [
      { id: uid(), label: "Bhagavad Gita" },
      { id: uid(), label: "Daily Classes" },
    ],
  },
  { id: uid(), label: "Connect" },
  { id: uid(), label: "Donate" },
  {
    id: uid(),
    label: "Additional Features",
    children: [
      { id: uid(), label: "Admin Panel" },
      { id: uid(), label: "Language Translation (English / Telugu / Hindi)" },
      { id: uid(), label: "WhatsApp Floating Icon" },
      { id: uid(), label: "Footer" },
    ],
  },
];

const DEFAULT_NOTES: DashNote[] = [
  {
    title: "Scope of Work",
    body: "This dashboard reflects the agreed project scope. Any additional pages, sections, features, or functionality requested after project approval will be treated as additional work and may incur additional development charges.",
  },
  {
    title: "Content & Data Upload",
    body: "The project includes website development and an admin panel for content management. We cannot guarantee complete data uploading for the entire website. A dedicated person should upload and maintain the website content. We will provide one complimentary training session (up to 1 hour) on using the admin panel.",
  },
  {
    title: "Progress Tracking",
    body: "The project progress bar is automatically updated based on completed tasks. Each completed section is marked with a checkbox, allowing you to track the current development status at any time.",
  },
  {
    title: "Source Code & Access",
    body: "During the development phase, source code, hosting, server, repository, and other development access will not be shared. Full ownership and access will be handed over only after the website has been completed, approved, and the final payment has been received in full.",
  },
  {
    title: "Revisions & Additional Requests",
    body: "Minor revisions within the agreed scope are included. Any new pages, features, integrations, or design changes beyond the approved scope will be considered additional work and will be quoted separately before implementation.",
  },
  {
    title: "Locked Pages",
    body: "A 🔒 Lock icon indicates that the page or section has been reviewed and approved. Once a page is locked, it is considered finalized, and no further changes or revisions will be made to that page. Any modification requests after a page has been locked may be treated as additional work and may incur extra charges.",
    tone: "warning",
  },
];

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function countAll(p: DashPage[]): number {
  let n = 0;
  for (const x of p) {
    n++;
    if (x.children) n += countAll(x.children);
  }
  return n;
}
function countChecked(p: DashPage[]): number {
  let n = 0;
  for (const x of p) {
    if (x.checked) n++;
    if (x.children) n += countChecked(x.children);
  }
  return n;
}
function cloneWithIds(p: DashPage[]): DashPage[] {
  return p.map((x) => ({
    ...x,
    id: uid(),
    children: x.children ? cloneWithIds(x.children) : undefined,
  }));
}

function toLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PaymentsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListAllPayments);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => list({ data: { password } }),
  });

  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [sessionsFor, setSessionsFor] = useState<Record<string, unknown> | null>(null);
  const [proofsFor, setProofsFor] = useState<Record<string, unknown> | null>(null);
  const [discountsOpen, setDiscountsOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<Record<string, unknown> | null>(null);

  const listDiscountCodes = useServerFn(adminListDiscountCodes);
  const { data: discountCodes = [] } = useQuery({
    queryKey: ["admin-discount-codes"],
    queryFn: () => listDiscountCodes({ data: { password } }),
  });
  const activeDiscountCount = discountCodes.filter((d) => d.is_active).length;
  const [search, setSearch] = useState("");

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "payments", row } }),
    onSuccess: () => {
      toast.success("Payment page saved");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "payments", id } }),
    onSuccess: () => {
      toast.success("Payment page deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const listReferralsFn = useServerFn(adminListReferrals);

  const resetPortal = useMutation({
    mutationFn: async (p: Record<string, unknown>) => {
      const ex = extractPortalData(p);
      const nextNotes = packPortalNotes(ex.visibleNotes, {
        portal_uid: ex.portalUid,
        invite_code: ex.inviteCode,
        client_phones: ex.clientPhones,
        referral_code: ex.referralCode,
        referral_created_at: ex.referralCreatedAt,
        referral_snapshots: [],
        referral_earnings: {
          redeemable_amount: 0,
          statements: [],
          withdrawals: [],
        },
        referral_portal_unlocked: ex.referralPortalUnlocked,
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

      try {
        const allReferrals = await listReferralsFn({ data: { password } });
        const codeUpper = ex.referralCode.trim().toUpperCase();
        const matching = ((allReferrals ?? []) as Array<Record<string, unknown>>).filter(
          (r) =>
            String(r.referrer_client_id ?? "") === String(p.id) ||
            (codeUpper &&
              String(r.referrer_code ?? "")
                .trim()
                .toUpperCase() === codeUpper),
        );
        await Promise.all(
          matching
            .filter((r) => r?.id)
            .map((r) => del({ data: { password, table: "referrals", id: String(r.id) } })),
        );
      } catch {
        /* ignore referral cleanup errors */
      }
    },
    onSuccess: () => {
      toast.success("Referral data has been reset");
      setResetTarget(null);
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      qc.invalidateQueries({ queryKey: ["admin-referrals"] });
      qc.invalidateQueries({ queryKey: ["admin-withdrawals"] });
      qc.invalidateQueries({ queryKey: ["portal-wallet"] });
      qc.invalidateQueries({ queryKey: ["portal-referrals"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to reset referral data"),
  });

  const toggleReferralPortal = useMutation({
    mutationFn: async (p: Record<string, unknown>) => {
      const ex = extractPortalData(p);
      const nextUnlocked = !ex.referralPortalUnlocked;
      const nextNotes = packPortalNotes(ex.visibleNotes, {
        portal_uid: ex.portalUid,
        invite_code: ex.inviteCode,
        client_phones: ex.clientPhones,
        referral_code: ex.referralCode,
        referral_created_at: ex.referralCreatedAt,
        referral_snapshots: ex.referralSnapshots,
        referral_earnings: ex.referralEarnings,
        referral_portal_unlocked: nextUnlocked,
        referral_access_requested: nextUnlocked ? false : ex.referralAccessRequested,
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
      return nextUnlocked;
    },
    onSuccess: (nextUnlocked) => {
      toast.success(
        nextUnlocked
          ? "Referral Portal unlocked for this client"
          : "Referral Portal locked for this client",
      );
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      qc.invalidateQueries({ queryKey: ["portal-referrals"] });
      qc.invalidateQueries({ queryKey: ["portal-wallet"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update referral portal access"),
  });

  const toggleNewMode = useMutation({
    mutationFn: ({ row, nextEnabled }: { row: Record<string, unknown>; nextEnabled: boolean }) => {
      const ex = extractPortalData(row);
      const nextNotes = packPortalNotes(ex.visibleNotes, {
        portal_uid: ex.portalUid,
        invite_code: ex.inviteCode,
        client_phones: ex.clientPhones,
        referral_code: ex.referralCode,
        referral_created_at: ex.referralCreatedAt,
        referral_snapshots: ex.referralSnapshots,
        referral_earnings: ex.referralEarnings,
        journey_stages: ex.journeyStages,
        payment_proofs: ex.paymentProofs,
        proofs_reset_at: ex.proofsResetAt ?? undefined,
        welcome_new_mode: nextEnabled,
        upi_qr_url: ex.upiQrUrl || undefined,
      });
      return upsert({
        data: {
          password,
          table: "payments",
          row: {
            id: row.id as string,
            dashboard_notes: nextNotes,
          },
        },
      });
    },
    onSuccess: (_res, vars) => {
      toast.success(
        `NEW Mode ${vars.nextEnabled ? "enabled" : "disabled"} for ${String(vars.row.title || "client portal")}`,
      );
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []) as Record<string, unknown>[];
  const filtered = rows.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const { portalUid, clientPhones } = extractPortalData(p);
    return (
      String(p.title ?? "")
        .toLowerCase()
        .includes(q) ||
      String(p.slug ?? "")
        .toLowerCase()
        .includes(q) ||
      portalUid.toLowerCase().includes(q) ||
      clientPhones.some((ph) => ph.toLowerCase().includes(q))
    );
  });

  const summary = rows.reduce<{ total: number; paid: number }>(
    (acc, p) => {
      const insts: Inst[] = Array.isArray(p.installments) ? (p.installments as Inst[]) : [];
      const total = Number(p.total_amount) || 0;
      const paid = insts.filter((i) => i.paid).reduce((a, b) => a + Number(b.amount || 0), 0);
      acc.total += total;
      acc.paid += paid;
      return acc;
    },
    { total: 0, paid: 0 },
  );
  const pending = Math.max(0, summary.total - summary.paid);

  const loginPortalUrl =
    typeof window !== "undefined" ? `${window.location.origin}/client-portal` : "/client-portal";

  return (
    <div>
      <SectionToolbar
        title="Client Portals"
        subtitle="Manage client portal access, phone allotment, unique UIDs, and payment milestones"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search portals, UIDs, or phones..."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDiscountsOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50/70 px-3 text-xs font-semibold text-orange-700 hover:bg-orange-100 transition"
            >
              <Tag className="h-3.5 w-3.5 text-orange-600" /> Discount Codes
              {activeDiscountCount > 0 && (
                <span className="rounded-full bg-orange-600 px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                  {activeDiscountCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(loginPortalUrl);
                toast.success("Copied client login link (/client-portal)");
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <KeyRound className="h-3.5 w-3.5 text-blue-600" /> Copy client login link
            </button>
            <PrimaryButton onClick={() => setEditing({})}>
              <Plus className="h-4 w-4" /> New client portal
            </PrimaryButton>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <MetricCard
          label="Payment Pages"
          value={String(rows.length)}
          hint={`${rows.filter((r) => r.status !== "hidden").length} active`}
          icon={Wallet}
          tone="blue"
        />
        <MetricCard
          label="Total Contracted"
          value={`₹${summary.total.toLocaleString("en-IN")}`}
          icon={IndianRupee}
          tone="slate"
        />
        <MetricCard
          label="Collected"
          value={`₹${summary.paid.toLocaleString("en-IN")}`}
          hint={
            summary.total > 0
              ? `${Math.round((summary.paid / summary.total) * 100)}% collected`
              : undefined
          }
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          label="Pending Balance"
          value={`₹${pending.toLocaleString("en-IN")}`}
          icon={Clock}
          tone="amber"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={rows.length === 0 ? "No payment pages yet" : "No matching payment pages"}
          description="Create a shareable payment link with UPI QR and milestone tracking."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 pl-5 pr-3">Client / Portal</th>
                  <th className="px-3 py-3.5">Payment Progress</th>
                  <th className="px-3 py-3.5">Status &amp; Modes</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => {
                  const insts: Inst[] = Array.isArray(p.installments)
                    ? (p.installments as Inst[])
                    : [];
                  const total = Number(p.total_amount) || 0;
                  const paid = insts
                    .filter((i) => i.paid)
                    .reduce((a, b) => a + Number(b.amount || 0), 0);
                  const paidCount = insts.filter((i) => i.paid).length;
                  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
                  const {
                    portalUid,
                    inviteCode,
                    clientPhones,
                    referralCode,
                    referralPortalUnlocked,
                    paymentProofs,
                    welcomeNewMode,
                  } = extractPortalData(p);
                  const url =
                    typeof window !== "undefined"
                      ? `${window.location.origin}/client-portal/${portalUid}`
                      : `/client-portal/${portalUid}`;

                  return (
                    <tr
                      key={p.id as string}
                      className="group transition hover:bg-blue-50/30 align-middle"
                    >
                      {/* Client & Portal UID */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3 min-w-[230px] max-w-[290px]">
                          <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden shrink-0 flex items-center justify-center">
                            {p.logo_url ? (
                              <img
                                src={p.logo_url as string}
                                className="w-full h-full object-contain p-1"
                                alt=""
                              />
                            ) : (
                              <Wallet className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {p.title as string}
                            </div>
                            <div
                              className="mt-0.5 text-[11px] font-mono text-slate-500 truncate"
                              title={`/client-portal/${portalUid}`}
                            >
                              /client-portal/{portalUid}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Payment Progress */}
                      <td className="px-3 py-3.5">
                        <div className="min-w-[185px] max-w-[220px] space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-900 tabular-nums">
                              ₹{paid.toLocaleString("en-IN")}{" "}
                              <span className="font-normal text-slate-400">
                                / ₹{total.toLocaleString("en-IN")}
                              </span>
                            </span>
                            <span className="font-bold text-[#1565d8] tabular-nums">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct >= 100 ? "bg-emerald-500" : "bg-blue-600"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {insts.length > 0
                              ? `${paidCount} of ${insts.length} milestones`
                              : "Direct UPI portal"}
                          </div>
                        </div>
                      </td>

                      {/* Status & Feature Flags */}
                      <td className="px-3 py-3.5">
                        <div className="flex flex-col items-start gap-1.5 min-w-[140px]">
                          <div className="flex flex-wrap items-center gap-1">
                            <StatusBadge status={String(p.status ?? "active")} />
                            <button
                              type="button"
                              disabled={toggleReferralPortal.isPending}
                              onClick={() => toggleReferralPortal.mutate(p)}
                              title={
                                referralPortalUnlocked
                                  ? "Click to lock Referral Portal"
                                  : "Click to unlock Referral Portal"
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                                referralPortalUnlocked
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
                                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-500/15 hover:bg-slate-200"
                              }`}
                            >
                              {referralPortalUnlocked ? (
                                <Unlock className="h-3 w-3" />
                              ) : (
                                <Lock className="h-3 w-3" />
                              )}
                              {referralPortalUnlocked ? "Referral: Unlocked" : "Referral: Locked"}
                            </button>
                            {extractPortalData(p).referralAccessRequested &&
                              !referralPortalUnlocked && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200/70">
                                  Access Requested
                                </span>
                              )}
                            {p.payment_locked ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200/70">
                                <Lock className="h-3 w-3" /> Locked
                              </span>
                            ) : null}
                            {p.dashboard_enabled ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-inset ring-blue-200/70">
                                <LayoutDashboard className="h-3 w-3" /> Dash
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              toggleNewMode.mutate({ row: p, nextEnabled: !welcomeNewMode })
                            }
                            disabled={toggleNewMode.isPending}
                            title="Toggle Welcome Splash Animation (NEW Mode) for this client portal"
                            className={`inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition ${
                              welcomeNewMode
                                ? "border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100"
                                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            <Sparkles
                              className={`h-3 w-3 ${
                                welcomeNewMode ? "text-violet-600" : "text-slate-400"
                              }`}
                            />
                            NEW Mode: {welcomeNewMode ? "ON" : "OFF"}
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 pl-3 pr-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <CopyBtn text={url} />
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            title="Open client portal"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setProofsFor(p)}
                            title="Review uploaded payment screenshots"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition"
                          >
                            <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Proofs</span>
                            {paymentProofs.length > 0 && (
                              <span className="rounded-full bg-emerald-600 px-1.5 py-0.2 text-[10px] font-semibold text-white tabular-nums">
                                {paymentProofs.length}
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSessionsFor(p)}
                            title="Manage Google Meet sessions"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                          >
                            <Video className="h-3.5 w-3.5 text-blue-600" />
                            <span>Meets</span>
                          </button>
                          <IconBtn onClick={() => setEditing(p)} title="Edit client portal">
                            <Pencil className="h-3.5 w-3.5" />
                          </IconBtn>
                          <IconBtn onClick={() => setResetTarget(p)} title="Reset referral data">
                            <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
                          </IconBtn>
                          <IconBtn
                            onClick={() => setDeletingId(p.id as string)}
                            title="Delete client portal"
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

      {editing && (
        <Modal
          title={editing.id ? "Edit payment page" : "New payment page"}
          subtitle="Configure UPI details, payment installments, and client project dashboard"
          size="xl"
          onClose={() => setEditing(null)}
        >
          <PaymentForm
            initial={editing}
            onSubmit={(r) => save.mutate(r)}
            saving={save.isPending}
            password={password}
          />
        </Modal>
      )}

      {sessionsFor && (
        <Modal
          title={`Sessions · ${sessionsFor.title as string}`}
          subtitle="Schedule Google Meet reviews and post-session summaries"
          size="xl"
          onClose={() => setSessionsFor(null)}
        >
          <SessionsManager paymentId={sessionsFor.id as string} password={password} />
        </Modal>
      )}

      {proofsFor && (
        <Modal
          title={`Payment Proofs · ${proofsFor.title as string}`}
          subtitle="Verify client-uploaded UPI/bank screenshots and mark milestones paid"
          size="xl"
          onClose={() => setProofsFor(null)}
        >
          <PaymentProofsManager
            paymentRow={proofsFor}
            password={password}
            onClose={() => setProofsFor(null)}
          />
        </Modal>
      )}

      {discountsOpen && (
        <Modal
          title="Payment Discount Codes"
          subtitle="Create active promo codes clients can apply during UPI checkout"
          size="xl"
          onClose={() => setDiscountsOpen(false)}
        >
          <DiscountCodesManager password={password} />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete payment page?"
        description="The shareable payment link and its dashboard configuration will be removed."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />

      <ConfirmDialog
        open={!!resetTarget}
        title="Reset referral data?"
        description={`This will erase all referral leads, progression stages, referral earnings, payout statements, and withdrawal history for "${String(resetTarget?.title ?? "this portal")}". Payments, milestones, and sessions will not be affected.`}
        confirmLabel="Reset Referral Data"
        busy={resetPortal.isPending}
        onCancel={() => setResetTarget(null)}
        onConfirm={() => resetTarget && resetPortal.mutate(resetTarget)}
      />
    </div>
  );
}

function PaymentForm({
  initial,
  onSubmit,
  saving,
  password,
}: {
  initial: Record<string, unknown>;
  onSubmit: (r: Record<string, unknown>) => void;
  saving: boolean;
  password: string;
}) {
  const extracted = extractPortalData(initial);
  const [portalUid, setPortalUid] = useState<string>(
    extracted.portalUid || generatePortalUid(String(initial.slug || initial.title || "")),
  );

  const [f, setF] = useState({
    id: (initial.id as string) || undefined,
    slug: (initial.slug as string) || "",
    title: (initial.title as string) || "",
    description: (initial.description as string) || "",
    logo_url: (initial.logo_url as string) || "",
    total_amount: Number(initial.total_amount) || 0,
    upi_id: (initial.upi_id as string) || "",
    upi_name: (initial.upi_name as string) || "Dev Creative Works",
    whatsapp_number: (initial.whatsapp_number as string) || "917013906671",
    status: (initial.status as string) || "active",
    payment_locked: !!initial.payment_locked,
    launch_at: toLocalInput((initial.launch_at as string) || ""),
  });
  const [insts, setInsts] = useState<Inst[]>(
    Array.isArray(initial.installments) ? (initial.installments as Inst[]) : [],
  );
  const [dashEnabled, setDashEnabled] = useState<boolean>(!!initial.dashboard_enabled);
  const [dashTitle, setDashTitle] = useState<string>((initial.dashboard_title as string) || "");
  const [pages, setPages] = useState<DashPage[]>(
    Array.isArray(initial.dashboard_pages) ? (initial.dashboard_pages as DashPage[]) : [],
  );
  const [notes, setNotes] = useState<DashNote[]>(extracted.visibleNotes);
  const [welcomeNewMode, setWelcomeNewMode] = useState<boolean>(extracted.welcomeNewMode);
  const [upiQrUrl, setUpiQrUrl] = useState<string>(extracted.upiQrUrl);

  const totalInsts = insts.reduce((a, b) => a + (Number(b.amount) || 0), 0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const phones = extracted.clientPhones;
        const uidVal = portalUid.trim() || generatePortalUid(f.slug || f.title);
        const unifiedCode = extracted.inviteCode || extracted.referralCode || "";
        onSubmit({
          ...f,
          upi_id: f.upi_id.trim(),
          upi_name: f.upi_name.trim(),
          portal_uid: uidVal,
          invite_code: unifiedCode,
          client_phone: phones.join(", "),
          referral_code: unifiedCode,
          launch_at: f.launch_at ? new Date(f.launch_at).toISOString() : null,
          slug: f.slug || slugify(f.title),
          installments: insts,
          dashboard_enabled: dashEnabled,
          dashboard_title: dashTitle,
          dashboard_pages: pages,
          dashboard_notes: packPortalNotes(notes, {
            portal_uid: uidVal,
            invite_code: unifiedCode,
            client_phones: phones,
            referral_code: unifiedCode,
            referral_created_at: extracted.referralCreatedAt,
            referral_snapshots: extracted.referralSnapshots,
            referral_earnings: extracted.referralEarnings,
            referral_portal_unlocked: extracted.referralPortalUnlocked,
            journey_stages: extracted.journeyStages,
            payment_proofs: extracted.paymentProofs,
            proofs_reset_at: extracted.proofsResetAt ?? undefined,
            welcome_new_mode: welcomeNewMode,
            upi_qr_url: upiQrUrl.trim() || undefined,
          }),
        });
      }}
      className="space-y-5"
    >
      {/* Client Portal Access & Unique ID */}
      <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <KeyRound className="h-4 w-4 text-blue-600" />
            Client Portal Login &amp; Unique ID
          </div>
          <span className="text-[11px] font-mono text-blue-700 bg-white border border-blue-200/80 rounded-md px-2 py-0.5">
            /client-portal/{portalUid}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 items-end">
          <FieldRow label="Unique Portal UID" hint="UUID">
            <div className="flex items-center gap-1.5">
              <TextInput
                value={portalUid}
                onChange={(v) => setPortalUid(v.replace(/[^A-Za-z0-9-]/g, ""))}
                placeholder="cd5b6222-87a8-4a88-a42c-3cf401078d4c"
                required
              />
              <button
                type="button"
                onClick={() => setPortalUid(generatePortalUid())}
                title="Generate new unique ID"
                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </FieldRow>
        </div>

        <div className="pt-2 border-t border-blue-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              NEW Mode · Welcome Opening Screen
            </div>
            <p className="text-[11px] text-slate-500">
              Show animated &ldquo;Welcome {f.title || "Business"} / Dev Creative Works · Opening
              Client Portal 0–100%&rdquo; screen when this portal opens.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer select-none shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={welcomeNewMode}
              onChange={(e) => setWelcomeNewMode(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            {welcomeNewMode ? "Enabled" : "Disabled"}
          </label>
        </div>
      </div>
      <FieldRow label="Title *">
        <TextInput
          value={f.title}
          onChange={(v) => setF({ ...f, title: v, slug: f.slug || slugify(v) })}
          required
        />
      </FieldRow>

      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Shareable slug *">
          <TextInput
            value={f.slug}
            onChange={(v) => setF({ ...f, slug: slugify(v) })}
            placeholder="acme-website"
            required
          />
        </FieldRow>
        <FieldRow label="Total amount (₹) *">
          <TextInput
            type="number"
            value={String(f.total_amount)}
            onChange={(v) => setF({ ...f, total_amount: Number(v) || 0 })}
            required
          />
        </FieldRow>
      </div>

      <FieldRow label="Client / Project logo">
        <ImageUpload
          value={f.logo_url}
          onChange={(v) => setF({ ...f, logo_url: v })}
          password={password}
        />
      </FieldRow>

      <FieldRow label="Description">
        <TextArea value={f.description} onChange={(v) => setF({ ...f, description: v })} />
      </FieldRow>

      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="UPI ID *">
          <TextInput
            value={f.upi_id}
            onChange={(v) => setF({ ...f, upi_id: v })}
            placeholder="yourname@upi"
          />
        </FieldRow>
        <FieldRow label="UPI payee name">
          <TextInput value={f.upi_name} onChange={(v) => setF({ ...f, upi_name: v })} />
        </FieldRow>
      </div>

      <FieldRow
        label="Official Merchant UPI QR Image (Optional)"
        hint="Recommended for PhonePe / GPay / Paytm Business QR"
      >
        <ImageUpload value={upiQrUrl} onChange={setUpiQrUrl} password={password} />
      </FieldRow>

      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="WhatsApp confirmation number">
          <TextInput
            value={f.whatsapp_number}
            onChange={(v) => setF({ ...f, whatsapp_number: v })}
            placeholder="917013906671"
          />
        </FieldRow>
        <FieldRow label="Status">
          <SelectInput value={f.status} onChange={(v) => setF({ ...f, status: v })}>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
          </SelectInput>
        </FieldRow>
      </div>

      <label
        className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
          f.payment_locked
            ? "bg-amber-50/70 border-amber-300"
            : "bg-slate-50/70 border-slate-200 hover:bg-slate-50"
        }`}
      >
        <input
          type="checkbox"
          checked={f.payment_locked}
          onChange={(e) => setF({ ...f, payment_locked: e.target.checked })}
          className="mt-0.5 accent-amber-600 w-4 h-4 rounded"
        />
        <div className="min-w-0">
          <div className="font-medium text-slate-900 text-sm inline-flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-amber-600" /> Lock payment (payment not open)
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Client sees the full page and dashboard, but pay buttons stay disabled until unlocked.
          </div>
        </div>
      </label>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="font-medium text-slate-900 text-sm inline-flex items-center gap-1.5 mb-1">
          <Rocket className="w-4 h-4 text-blue-600" /> Website launch date
        </div>
        <div className="text-xs text-slate-500 mb-2.5">
          Leave empty to show &quot;Coming Soon&quot; on the client page.
        </div>
        <input
          type="datetime-local"
          value={f.launch_at}
          onChange={(e) => setF({ ...f, launch_at: e.target.value })}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
        />
      </div>

      {/* Payment Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-medium text-slate-900 text-sm">Payment breakdown</div>
            <div className="text-xs text-slate-500 tabular-nums">
              Total installments: ₹{totalInsts.toLocaleString("en-IN")}{" "}
              {totalInsts !== f.total_amount && f.total_amount > 0 ? (
                <span className="text-amber-600 font-medium">· doesn&apos;t match total</span>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setInsts([
                ...insts,
                { label: `Installment ${insts.length + 1}`, amount: 0, paid: false },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add milestone
          </button>
        </div>

        <div className="space-y-2">
          {insts.length === 0 && (
            <div className="text-xs text-slate-400 text-center py-4 bg-white rounded-lg border border-dashed border-slate-200">
              No installments yet — split the total into milestones (e.g. 50% advance, 50% on
              delivery).
            </div>
          )}
          {insts.map((inst, i) => (
            <div key={i} className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="grid grid-cols-12 gap-2 items-center">
                <input
                  value={inst.label}
                  onChange={(e) =>
                    setInsts(insts.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))
                  }
                  placeholder="Label"
                  className="col-span-5 rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-sm focus:outline-none focus:border-blue-500 focus:bg-white"
                />
                <input
                  type="number"
                  value={inst.amount}
                  onChange={(e) =>
                    setInsts(
                      insts.map((x, j) =>
                        j === i ? { ...x, amount: Number(e.target.value) || 0 } : x,
                      ),
                    )
                  }
                  placeholder="Amount"
                  className="col-span-3 rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-sm tabular-nums focus:outline-none focus:border-blue-500 focus:bg-white"
                />
                <label className="col-span-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!inst.paid}
                    onChange={(e) =>
                      setInsts(
                        insts.map((x, j) =>
                          j === i
                            ? {
                                ...x,
                                paid: e.target.checked,
                                paid_at: e.target.checked
                                  ? x.paid_at || new Date().toISOString()
                                  : null,
                              }
                            : x,
                        ),
                      )
                    }
                    className="accent-emerald-600 rounded"
                  />
                  Paid
                </label>
                <button
                  type="button"
                  onClick={() => setInsts(insts.filter((_, j) => j !== i))}
                  className="col-span-1 h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600 text-slate-400 flex items-center justify-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <label className="col-span-6 text-[11px] text-slate-500 font-medium">
                  Due date
                  <input
                    type="date"
                    value={inst.due_date ? inst.due_date.slice(0, 10) : ""}
                    onChange={(e) =>
                      setInsts(
                        insts.map((x, j) =>
                          j === i ? { ...x, due_date: e.target.value || null } : x,
                        ),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/40 px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </label>
                {inst.paid && (
                  <label className="col-span-6 text-[11px] text-slate-500 font-medium">
                    Paid on
                    <input
                      type="date"
                      value={inst.paid_at ? inst.paid_at.slice(0, 10) : ""}
                      onChange={(e) =>
                        setInsts(
                          insts.map((x, j) =>
                            j === i
                              ? {
                                  ...x,
                                  paid_at: e.target.value
                                    ? new Date(e.target.value).toISOString()
                                    : null,
                                }
                              : x,
                          ),
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/40 px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>

        {f.total_amount > 0 && insts.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const each = Math.round((f.total_amount / insts.length) * 100) / 100;
              const remainder =
                Math.round((f.total_amount - each * (insts.length - 1)) * 100) / 100;
              setInsts(
                insts.map((x, i) => ({ ...x, amount: i === insts.length - 1 ? remainder : each })),
              );
            }}
            className="mt-3 text-xs text-blue-600 font-medium hover:underline"
          >
            Split total evenly
          </button>
        )}
      </div>

      <DashboardEditor
        enabled={dashEnabled}
        onEnabled={setDashEnabled}
        title={dashTitle}
        onTitle={setDashTitle}
        pages={pages}
        onPages={setPages}
        notes={notes}
        onNotes={setNotes}
      />

      <SaveBtn saving={saving} label="Save payment page" />
    </form>
  );
}

/* --------- Dashboard editor --------- */
function DashboardEditor({
  enabled,
  onEnabled,
  title,
  onTitle,
  pages,
  onPages,
  notes,
  onNotes,
}: {
  enabled: boolean;
  onEnabled: (v: boolean) => void;
  title: string;
  onTitle: (v: string) => void;
  pages: DashPage[];
  onPages: (v: DashPage[]) => void;
  notes: DashNote[];
  onNotes: (v: DashNote[]) => void;
}) {
  const total = countAll(pages);
  const done = countChecked(pages);
  const pct = total ? Math.round((done / total) * 100) : 0;

  const loadTemplate = () => {
    onPages(cloneWithIds(ISKCON_TEMPLATE));
    if (notes.length === 0) onNotes(DEFAULT_NOTES);
    if (!title) onTitle("ISKCON Kurnool Website Development Dashboard");
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onEnabled(e.target.checked)}
            className="accent-blue-600 w-4 h-4 rounded"
          />
          <span className="font-medium text-slate-900 text-sm inline-flex items-center gap-1.5">
            <LayoutDashboard className="w-4 h-4 text-blue-600" /> Project dashboard on payment page
          </span>
        </label>
        <button
          type="button"
          onClick={loadTemplate}
          className="text-xs font-medium text-blue-600 hover:underline"
        >
          Load ISKCON template
        </button>
      </div>

      {enabled && (
        <div className="space-y-3">
          <FieldRow label="Dashboard title">
            <TextInput
              value={title}
              onChange={onTitle}
              placeholder="ISKCON Kurnool Website Development Dashboard"
            />
          </FieldRow>

          <div className="rounded-lg bg-white border border-slate-200 p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-medium text-slate-500">Website progress</div>
              <div className="text-xs font-semibold text-slate-900 tabular-nums">
                {pct}% · {done}/{total}
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg bg-white border border-slate-200 p-3">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-xs font-medium text-slate-600">Pages & Features</div>
              <button
                type="button"
                onClick={() => onPages([...pages, { id: uid(), label: "New page" }])}
                className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add page
              </button>
            </div>
            {pages.length === 0 && (
              <div className="text-xs text-slate-400 text-center py-4">
                No pages yet. Click &quot;Load ISKCON template&quot; or &quot;Add page&quot;.
              </div>
            )}
            <div className="space-y-1.5">
              {pages.map((p, i) => (
                <PageEditor
                  key={p.id}
                  page={p}
                  depth={0}
                  onChange={(next) => onPages(pages.map((x, j) => (j === i ? next : x)))}
                  onDelete={() => onPages(pages.filter((_, j) => j !== i))}
                />
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-white border border-slate-200 p-3">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-xs font-medium text-slate-600">Important Notes</div>
              <div className="flex items-center gap-3">
                {notes.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onNotes(DEFAULT_NOTES)}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Load defaults
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNotes([...notes, { title: "", body: "" }])}
                  className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add note
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {notes.map((n, i) => (
                <div
                  key={i}
                  className="grid grid-cols-12 gap-2 items-start bg-slate-50 rounded-lg p-2"
                >
                  <input
                    value={n.title || ""}
                    onChange={(e) =>
                      onNotes(notes.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))
                    }
                    placeholder="Title (optional)"
                    className="col-span-5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                  />
                  <textarea
                    value={n.body}
                    onChange={(e) =>
                      onNotes(notes.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))
                    }
                    placeholder="Body"
                    rows={2}
                    className="col-span-5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                  />
                  <select
                    value={n.tone || "info"}
                    onChange={(e) =>
                      onNotes(
                        notes.map((x, j) =>
                          j === i ? { ...x, tone: e.target.value as "info" | "warning" } : x,
                        ),
                      )
                    }
                    className="col-span-1 rounded-md border border-slate-200 bg-white px-1 py-1.5 text-xs"
                  >
                    <option value="info">Info</option>
                    <option value="warning">Warn</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onNotes(notes.filter((_, j) => j !== i))}
                    className="col-span-1 h-8 w-8 rounded-md bg-white hover:bg-red-50 hover:text-red-600 text-slate-400 flex items-center justify-center border border-slate-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PageEditor({
  page,
  depth,
  onChange,
  onDelete,
}: {
  page: DashPage;
  depth: number;
  onChange: (p: DashPage) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(true);
  const hasKids = !!page.children?.length;

  return (
    <div>
      <div
        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
          page.locked
            ? "bg-emerald-50/50 border-emerald-200"
            : page.checked
              ? "bg-blue-50/50 border-blue-200"
              : "bg-white border-slate-200"
        }`}
        style={{ marginLeft: depth * 16 }}
      >
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="h-5 w-5 flex items-center justify-center text-slate-400 shrink-0"
        >
          {hasKids ? (
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${open ? "" : "-rotate-90"}`}
            />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
          )}
        </button>
        <input
          type="checkbox"
          checked={!!page.checked}
          onChange={(e) => onChange({ ...page, checked: e.target.checked })}
          className="accent-emerald-600 w-4 h-4 shrink-0 rounded"
          title="Mark completed"
        />
        <input
          value={page.label}
          onChange={(e) => onChange({ ...page, label: e.target.value })}
          className="flex-1 min-w-0 rounded-md border border-transparent hover:border-slate-200 focus:border-blue-500 bg-transparent px-1.5 py-1 text-sm text-slate-800 focus:outline-none focus:bg-white"
        />
        <button
          type="button"
          onClick={() => onChange({ ...page, locked: !page.locked })}
          className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 transition ${
            page.locked
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-500 hover:text-blue-600"
          }`}
          title={page.locked ? "Unlock page" : "Lock page (no more changes)"}
        >
          {page.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...page,
              children: [...(page.children || []), { id: uid(), label: "New item" }],
            })
          }
          className="h-7 w-7 rounded-md bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-500 flex items-center justify-center shrink-0 transition"
          title="Add sub-page"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="h-7 w-7 rounded-md bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500 flex items-center justify-center shrink-0 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      {hasKids && open && (
        <div className="mt-1.5 space-y-1.5">
          {page.children!.map((c, i) => (
            <PageEditor
              key={c.id}
              page={c}
              depth={depth + 1}
              onChange={(next) =>
                onChange({ ...page, children: page.children!.map((x, j) => (j === i ? next : x)) })
              }
              onDelete={() =>
                onChange({ ...page, children: page.children!.filter((_, j) => j !== i) })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------ SESSIONS MANAGER ------------ */
function SessionsManager({ paymentId, password }: { paymentId: string; password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListSessions);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-sessions", paymentId],
    queryFn: () => list({ data: { password, payment_id: paymentId } }),
  });
  const [editing, setEditing] = useState<MeetSessionRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<Record<string, unknown> | null>(null);

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "sessions", row: { ...row, payment_id: paymentId } } }),
    onSuccess: () => {
      toast.success("Session saved");
      qc.invalidateQueries({ queryKey: ["admin-sessions", paymentId] });
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "sessions", id } }),
    onSuccess: () => {
      toast.success("Session deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-sessions", paymentId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []) as MeetSessionRow[];
  const now = Date.now();
  const upcoming = rows.filter(
    (s) =>
      s.scheduled_at &&
      new Date(s.scheduled_at).getTime() + (s.duration_minutes || 30) * 60000 > now,
  );
  const done = rows.filter(
    (s) =>
      s.scheduled_at &&
      new Date(s.scheduled_at).getTime() + (s.duration_minutes || 30) * 60000 <= now,
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-slate-500">Google Meet sessions for this project</div>
        <PrimaryButton
          size="sm"
          onClick={() => setEditing({ title: "", scheduled_at: "", duration_minutes: 30 })}
        >
          <Plus className="w-3.5 h-3.5" /> New session
        </PrimaryButton>
      </div>

      <div className="space-y-5">
        <SessionGroup
          label={`Upcoming (${upcoming.length})`}
          rows={upcoming}
          onEdit={setEditing}
          onDelete={(id) => setDeletingId(id)}
        />
        <SessionGroup
          label={`Completed (${done.length})`}
          rows={done}
          onEdit={setEditing}
          onDelete={(id) => setDeletingId(id)}
        />
      </div>

      {editing && (
        <Modal
          title={editing.id ? "Edit session" : "New session"}
          subtitle="Meeting schedule, Meet URL, and post-session summary"
          onClose={() => setEditing(null)}
        >
          <SessionForm initial={editing} saving={save.isPending} onSubmit={(r) => save.mutate(r)} />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete session?"
        description="This meeting record and its summary will be permanently removed."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}

function SessionGroup({
  label,
  rows,
  onEdit,
  onDelete,
}: {
  label: string;
  rows: MeetSessionRow[];
  onEdit: (r: MeetSessionRow) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
        {label}
      </div>
      {rows.length === 0 && (
        <div className="text-xs text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-4 text-center">
          No sessions
        </div>
      )}
      <div className="space-y-2">
        {rows.map((s) => {
          const d = s.scheduled_at ? new Date(s.scheduled_at) : null;
          return (
            <div
              key={s.id}
              className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3"
            >
              <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-900 text-sm truncate">
                  {s.title || "Untitled session"}
                </div>
                <div className="text-xs text-slate-500 truncate tabular-nums">
                  {d
                    ? d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                    : "No date"}{" "}
                  · {s.duration_minutes || 30}min{" "}
                  {s.related_section ? `· § ${s.related_section}` : ""}
                </div>
              </div>
              <IconBtn onClick={() => onEdit(s)} title="Edit session">
                <Pencil className="w-3.5 h-3.5" />
              </IconBtn>
              <IconBtn onClick={() => onDelete(s.id!)} title="Delete session" variant="danger">
                <Trash2 className="w-3.5 h-3.5" />
              </IconBtn>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SessionForm({
  initial,
  onSubmit,
  saving,
}: {
  initial: MeetSessionRow;
  onSubmit: (r: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const [f, setF] = useState({
    id: initial.id,
    title: initial.title || "",
    scheduled_at: toLocalInput(initial.scheduled_at || ""),
    duration_minutes: initial.duration_minutes || 30,
    agenda: initial.agenda || "",
    related_section: initial.related_section || "",
    meet_link: initial.meet_link || "",
    participants: (initial.participants || []).join(", "),
    client_acknowledged: !!initial.client_acknowledged,
  });
  const [summary, setSummary] = useState<SessionSummary>(initial.summary || {});
  const isPast =
    f.scheduled_at && new Date(f.scheduled_at).getTime() + f.duration_minutes * 60000 <= Date.now();

  const fields: Array<[keyof SessionSummary, string]> = [
    ["discussed", "What we discussed"],
    ["decisions", "Decisions made"],
    ["changes", "Changes requested"],
    ["approved", "Client approved"],
    ["dev_actions", "Developer action items"],
    ["client_actions", "Client action items"],
    ["next_session", "Next session / follow-up"],
    ["related", "Related sections"],
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...f,
          scheduled_at: f.scheduled_at ? new Date(f.scheduled_at).toISOString() : null,
          participants: f.participants
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          summary,
          status: isPast
            ? Object.values(summary).some(Boolean)
              ? "summary_added"
              : "completed"
            : "scheduled",
        });
      }}
      className="space-y-4"
    >
      <FieldRow label="Session title *">
        <TextInput
          value={f.title}
          onChange={(v) => setF({ ...f, title: v })}
          placeholder="About Section Review"
          required
        />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Date & time *">
          <input
            type="datetime-local"
            required
            value={f.scheduled_at}
            onChange={(e) => setF({ ...f, scheduled_at: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
          />
        </FieldRow>
        <FieldRow label="Duration (minutes)">
          <TextInput
            type="number"
            value={String(f.duration_minutes)}
            onChange={(v) => setF({ ...f, duration_minutes: Number(v) || 30 })}
          />
        </FieldRow>
      </div>
      <FieldRow label="Purpose / agenda">
        <TextArea value={f.agenda} onChange={(v) => setF({ ...f, agenda: v })} />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Related website section">
          <TextInput
            value={f.related_section}
            onChange={(v) => setF({ ...f, related_section: v })}
            placeholder="About / Temple / Media…"
          />
        </FieldRow>
        <FieldRow label="Google Meet link">
          <TextInput
            value={f.meet_link}
            onChange={(v) => setF({ ...f, meet_link: v })}
            placeholder="https://meet.google.com/…"
          />
        </FieldRow>
      </div>
      <FieldRow label="Participants" hint="Comma separated">
        <TextInput
          value={f.participants}
          onChange={(v) => setF({ ...f, participants: v })}
          placeholder="Devesh, Client Name"
        />
      </FieldRow>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-medium text-slate-900 text-sm">Post-session summary</div>
          <div className="text-[11px] font-medium text-slate-400">
            {isPast ? "Session ended" : "Fill after the session"}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {fields.map(([k, label]) => (
            <label key={k} className="text-xs font-medium text-slate-600">
              {label}
              <textarea
                value={summary[k] || ""}
                onChange={(e) => setSummary({ ...summary, [k]: e.target.value })}
                rows={2}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </label>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={f.client_acknowledged}
            onChange={(e) => setF({ ...f, client_acknowledged: e.target.checked })}
            className="accent-emerald-600 w-4 h-4 rounded"
          />
          Client acknowledged
        </label>
      </div>

      <SaveBtn saving={saving} label="Save session" />
    </form>
  );
}
