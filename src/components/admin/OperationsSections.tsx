import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminDelete,
  adminListAllClientLogos,
  adminListAllPayments,
  adminListAllProjects,
  adminListContacts,
  adminListReferrals,
  adminUpsert,
} from "@/lib/admin.functions";
import {
  adminGetSiteSettings,
  adminSaveSiteSettings,
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
} from "@/lib/site-settings.functions";
import { toast } from "sonner";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  Globe,
  Image as ImageIcon,
  Inbox,
  Loader2,
  MessageCircle,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { ImageUpload } from "@/components/admin/ImageUpload";
import logoAsset from "@/assets/dev-logo.png.asset.json";
import {
  type AdminTab,
  ConfirmDialog,
  EmptyState,
  FilterPill,
  IconBtn,
  MetricCard,
  SectionToolbar,
  StatusBadge,
} from "@/components/admin/AdminUI";

export { ReferralsTab } from "@/components/admin/ReferralsManagement";

/* ------------ OVERVIEW ------------ */
export function OverviewTab({
  password,
  onNavigate,
}: {
  password: string;
  onNavigate: (tab: AdminTab) => void;
}) {
  const listProjects = useServerFn(adminListAllProjects);
  const listLogos = useServerFn(adminListAllClientLogos);
  const listPayments = useServerFn(adminListAllPayments);
  const listContacts = useServerFn(adminListContacts);
  const listReferrals = useServerFn(adminListReferrals);
  const getSite = useServerFn(adminGetSiteSettings);
  const saveSite = useServerFn(adminSaveSiteSettings);
  const qc = useQueryClient();

  const { data: siteSettings } = useQuery({
    queryKey: ["admin-site-settings"],
    queryFn: () => getSite({ data: { password } }),
  });

  const currentSite = siteSettings ?? DEFAULT_SITE_SETTINGS;
  const [csHeadline, setCsHeadline] = useState(currentSite.headline);
  const [csSubheadline, setCsSubheadline] = useState(currentSite.subheadline);
  const [csLogoUrl, setCsLogoUrl] = useState(currentSite.logoUrl);
  const [csVisionImageUrl, setCsVisionImageUrl] = useState(currentSite.visionImageUrl);

  useEffect(() => {
    if (siteSettings) {
      setCsHeadline(siteSettings.headline);
      setCsSubheadline(siteSettings.subheadline);
      setCsLogoUrl(siteSettings.logoUrl);
      setCsVisionImageUrl(siteSettings.visionImageUrl);
    }
  }, [siteSettings]);

  const updateSiteMutation = useMutation({
    mutationFn: (next: {
      comingSoonEnabled: boolean;
      headline?: string;
      subheadline?: string;
      logoUrl?: string;
      visionImageUrl?: string;
      screenshotProtectionEnabled?: boolean;
      actionLabel?: string;
    }) =>
      saveSite({
        data: {
          password,
          comingSoonEnabled: next.comingSoonEnabled,
          headline: next.headline ?? csHeadline,
          subheadline: next.subheadline ?? csSubheadline,
          logoUrl: next.logoUrl !== undefined ? next.logoUrl : csLogoUrl,
          visionImageUrl:
            next.visionImageUrl !== undefined ? next.visionImageUrl : csVisionImageUrl,
          screenshotProtectionEnabled:
            next.screenshotProtectionEnabled !== undefined
              ? next.screenshotProtectionEnabled
              : currentSite.screenshotProtectionEnabled,
        },
      }),
    onSuccess: (saved: SiteSettings, vars) => {
      qc.setQueryData(["admin-site-settings"], saved);
      qc.setQueryData(["site-settings"], saved);
      qc.invalidateQueries({ queryKey: ["admin-site-settings"] });
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      if (vars.actionLabel) {
        toast.success(vars.actionLabel);
      } else {
        toast.success(
          saved.comingSoonEnabled
            ? "Coming Soon mode ENABLED on main website"
            : "Coming Soon mode DISABLED — main website is Live!",
        );
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: projects } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: () => listProjects({ data: { password } }),
  });
  const { data: logos } = useQuery({
    queryKey: ["admin-logos"],
    queryFn: () => listLogos({ data: { password } }),
  });
  const { data: payments } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => listPayments({ data: { password } }),
  });
  const { data: contacts } = useQuery({
    queryKey: ["admin-contacts"],
    queryFn: () => listContacts({ data: { password } }),
  });
  const { data: referrals } = useQuery({
    queryKey: ["admin-referrals"],
    queryFn: () => listReferrals({ data: { password } }),
  });

  const projectRows = (projects ?? []) as Record<string, unknown>[];
  const paymentRows = (payments ?? []) as Record<string, unknown>[];
  const contactRows = (contacts ?? []) as Record<string, unknown>[];
  const referralRows = (referrals ?? []) as Record<string, unknown>[];

  const publishedProjects = projectRows.filter((p) => p.status === "published").length;
  const newLeads = contactRows.filter((c) => c.status === "new").length;
  const confirmedRefs = referralRows.filter((r) =>
    ["converted", "project_confirmed", "reward_paid"].includes(String(r.status)),
  ).length;

  const paymentTotals = paymentRows.reduce<{ total: number; paid: number }>(
    (acc, p) => {
      const insts = Array.isArray(p.installments)
        ? (p.installments as Array<{ amount?: number; paid?: boolean }>)
        : [];
      const total = Number(p.total_amount) || 0;
      const paid = insts.filter((i) => i.paid).reduce((a, b) => a + Number(b.amount || 0), 0);
      acc.total += total;
      acc.paid += paid;
      return acc;
    },
    { total: 0, paid: 0 },
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
          Workspace Overview
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Real-time snapshot of your portfolio, client payments, leads, and referrals.
        </p>
      </div>

      {/* Main Website Coming Soon / Revamp Visibility Switch */}
      <div
        className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
          currentSite.comingSoonEnabled
            ? "border-orange-200 bg-orange-50/40"
            : "border-emerald-200 bg-emerald-50/35"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                currentSite.comingSoonEnabled
                  ? "border-orange-200 bg-orange-100 text-orange-700"
                  : "border-emerald-200 bg-emerald-100 text-emerald-700"
              }`}
            >
              {currentSite.comingSoonEnabled ? (
                <Clock className="h-5 w-5" />
              ) : (
                <Globe className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Main Website Visibility (Coming Soon Mode)
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    currentSite.comingSoonEnabled
                      ? "bg-orange-100 text-orange-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {currentSite.comingSoonEnabled ? "COMING SOON ACTIVE" : "LIVE WEBSITE"}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {currentSite.comingSoonEnabled
                  ? "Visitors on `/` see the Coming Soon revamp screen. Client Portal (`/client-portal`) remains fully accessible."
                  : "Main agency website (`/`) is publicly visible to all visitors."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview `/`
            </a>
            <button
              type="button"
              disabled={updateSiteMutation.isPending}
              onClick={() =>
                updateSiteMutation.mutate({ comingSoonEnabled: !currentSite.comingSoonEnabled })
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white transition disabled:opacity-60 ${
                currentSite.comingSoonEnabled
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-orange-600 hover:bg-orange-700"
              }`}
            >
              {updateSiteMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : currentSite.comingSoonEnabled ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              {currentSite.comingSoonEnabled ? "Disable (Go Live)" : "Enable Coming Soon"}
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200/70 grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Coming Soon Headline
            </label>
            <input
              type="text"
              value={csHeadline}
              onChange={(e) => setCsHeadline(e.target.value)}
              placeholder="We are revamping our website"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div className="sm:col-span-6">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Subheadline Message
            </label>
            <input
              type="text"
              value={csSubheadline}
              onChange={(e) => setCsSubheadline(e.target.value)}
              placeholder="A fresh new digital experience is launching soon..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              disabled={updateSiteMutation.isPending}
              onClick={() =>
                updateSiteMutation.mutate({
                  comingSoonEnabled: currentSite.comingSoonEnabled,
                  headline: csHeadline,
                  subheadline: csSubheadline,
                  actionLabel: "Coming Soon copy saved",
                })
              }
              className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800 transition disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" /> Save Copy
            </button>
          </div>
        </div>
      </div>

      {/* Main Website Brand Logo Uploader */}
      <div className="rounded-xl border border-blue-200/80 bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-xl border border-blue-100 bg-[#F7FAFF] p-1.5 flex items-center justify-center shrink-0">
              <img
                src={csLogoUrl || logoAsset.url}
                alt="Main Website Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-blue-600" />
                Main Website Logo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload your primary brand logo. Automatically updates the website header, footer,
                Coming Soon page, Client Portal, and Admin console.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentSite.logoUrl && (
              <button
                type="button"
                disabled={updateSiteMutation.isPending}
                onClick={() => {
                  setCsLogoUrl("");
                  updateSiteMutation.mutate({
                    comingSoonEnabled: currentSite.comingSoonEnabled,
                    logoUrl: "",
                    actionLabel: "Reset to default website logo",
                  });
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Default
              </button>
            )}
            <button
              type="button"
              disabled={updateSiteMutation.isPending}
              onClick={() =>
                updateSiteMutation.mutate({
                  comingSoonEnabled: currentSite.comingSoonEnabled,
                  logoUrl: csLogoUrl,
                  actionLabel: csLogoUrl
                    ? "Main website logo updated!"
                    : "Reset to default website logo",
                })
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 text-xs font-semibold text-white transition disabled:opacity-60"
            >
              {updateSiteMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Main Logo
            </button>
          </div>
        </div>

        <div className="max-w-sm">
          <ImageUpload value={csLogoUrl} onChange={setCsLogoUrl} />
        </div>
      </div>

      {/* Homepage Vision Section Image */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">Homepage Vision Image</div>
            <p className="text-xs text-slate-500 mt-0.5">
              Displayed on the right side of the &ldquo;Our vision — Every business online.&rdquo;
              homepage section.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {currentSite.visionImageUrl && (
              <button
                type="button"
                disabled={updateSiteMutation.isPending}
                onClick={() => {
                  setCsVisionImageUrl("");
                  updateSiteMutation.mutate({
                    comingSoonEnabled: currentSite.comingSoonEnabled,
                    visionImageUrl: "",
                    actionLabel: "Reset Vision image to default",
                  });
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Default
              </button>
            )}
            <button
              type="button"
              disabled={updateSiteMutation.isPending}
              onClick={() =>
                updateSiteMutation.mutate({
                  comingSoonEnabled: currentSite.comingSoonEnabled,
                  visionImageUrl: csVisionImageUrl,
                  actionLabel: csVisionImageUrl
                    ? "Homepage Vision image updated!"
                    : "Reset Vision image to default",
                })
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 text-xs font-semibold text-white transition disabled:opacity-60"
            >
              {updateSiteMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Vision Image
            </button>
          </div>
        </div>

        <div className="max-w-sm">
          <ImageUpload value={csVisionImageUrl} onChange={setCsVisionImageUrl} />
        </div>
      </div>

      {/* Client Portal Screenshot Protection Switch */}
      <div
        className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          currentSite.screenshotProtectionEnabled
            ? "border-blue-200 bg-blue-50/40"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
              currentSite.screenshotProtectionEnabled
                ? "border-blue-200 bg-blue-100 text-blue-700"
                : "border-slate-200 bg-slate-100 text-slate-500"
            }`}
          >
            {currentSite.screenshotProtectionEnabled ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <ShieldAlert className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Client Portal Screenshot Protection
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  currentSite.screenshotProtectionEnabled
                    ? "bg-blue-100 text-blue-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {currentSite.screenshotProtectionEnabled ? "ENABLED" : "DISABLED"}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {currentSite.screenshotProtectionEnabled
                ? "Blurs & locks Client Portal pages on window blur/capture hotkeys, disables right-click/print/copy, and displays a security watermark."
                : "Screenshot protection curtain, hotkey lock, copy lock, and watermark are currently turned off on Client Portal pages."}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={updateSiteMutation.isPending}
          onClick={() =>
            updateSiteMutation.mutate({
              comingSoonEnabled: currentSite.comingSoonEnabled,
              screenshotProtectionEnabled: !currentSite.screenshotProtectionEnabled,
              actionLabel: currentSite.screenshotProtectionEnabled
                ? "Screenshot protection DISABLED for Client Portal"
                : "Screenshot protection ENABLED for Client Portal",
            })
          }
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white transition disabled:opacity-60 shrink-0 ${
            currentSite.screenshotProtectionEnabled
              ? "bg-slate-700 hover:bg-slate-800"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {updateSiteMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : currentSite.screenshotProtectionEnabled ? (
            <ShieldAlert className="h-3.5 w-3.5" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5" />
          )}
          {currentSite.screenshotProtectionEnabled ? "Disable Protection" : "Enable Protection"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          label="Revenue Collected"
          value={`₹${paymentTotals.paid.toLocaleString("en-IN")}`}
          hint={`of ₹${paymentTotals.total.toLocaleString("en-IN")} across ${paymentRows.length} pages`}
          icon={Wallet}
          tone="emerald"
          onClick={() => onNavigate("payments")}
        />
        <MetricCard
          label="New Leads"
          value={String(newLeads)}
          hint={`${contactRows.length} total inquiries`}
          icon={Inbox}
          tone="blue"
          onClick={() => onNavigate("contacts")}
        />
        <MetricCard
          label="Published Projects"
          value={String(publishedProjects)}
          hint={`${projectRows.length} total`}
          icon={Briefcase}
          tone="violet"
          onClick={() => onNavigate("projects")}
        />
        <MetricCard
          label="Confirmed Referrals"
          value={String(confirmedRefs)}
          hint={`${referralRows.length} total submissions`}
          icon={Gift}
          tone="amber"
          onClick={() => onNavigate("referrals")}
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Recent Leads */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Leads</h2>
              <p className="text-xs text-slate-500">Latest contact form inquiries</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("contacts")}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {contactRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No leads submitted yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {contactRows.slice(0, 5).map((c) => (
                <div
                  key={c.id as string}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {c.name as string}
                      </span>
                      <StatusBadge status={String(c.status ?? "new")} />
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {(c.business_name as string) ||
                        (c.email as string) ||
                        (c.phone as string) ||
                        "—"}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Date(c.created_at as string).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Payment Pages */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Active Payment Links</h2>
              <p className="text-xs text-slate-500">Collection status by client</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("payments")}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {paymentRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No payment pages created yet.</p>
          ) : (
            <div className="space-y-3.5">
              {paymentRows.slice(0, 4).map((p) => {
                const insts = Array.isArray(p.installments)
                  ? (p.installments as Array<{ amount?: number; paid?: boolean }>)
                  : [];
                const total = Number(p.total_amount) || 0;
                const paid = insts
                  .filter((i) => i.paid)
                  .reduce((a, b) => a + Number(b.amount || 0), 0);
                const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
                return (
                  <div key={p.id as string} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 truncate">
                        {p.title as string}
                      </span>
                      <span className="text-slate-500 tabular-nums shrink-0">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-500" : "bg-blue-600"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Jump */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Quick Navigation</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {(
            [
              { tab: "projects", label: "Projects", count: projectRows.length, icon: Briefcase },
              { tab: "logos", label: "Client Logos", count: (logos ?? []).length, icon: Users },
              { tab: "payments", label: "Client Portals", count: paymentRows.length, icon: Wallet },
              { tab: "referrals", label: "Referrals", count: referralRows.length, icon: Gift },
              { tab: "contacts", label: "Leads", count: contactRows.length, icon: Inbox },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2.5 text-left transition hover:border-slate-300 hover:bg-white"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-4 w-4 text-slate-500 shrink-0" />
                  <span className="text-xs font-medium text-slate-800 truncate">{item.label}</span>
                </div>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------ LEADS / CONTACTS ------------ */
export function ContactsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListContacts);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-contacts"],
    queryFn: () => list({ data: { password } }),
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const update = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "contacts", row } }),
    onSuccess: () => {
      toast.success("Lead status updated");
      qc.invalidateQueries({ queryKey: ["admin-contacts"] });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "contacts", id } }),
    onSuccess: () => {
      toast.success("Lead deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-contacts"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to delete lead"),
  });

  const statuses = [
    { v: "new", label: "New" },
    { v: "in_progress", label: "In Progress" },
    { v: "won", label: "Won" },
    { v: "lost", label: "Lost" },
  ];

  const rows = (data ?? []) as Record<string, unknown>[];
  const filtered = rows.filter((c) => {
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(c.name ?? "")
        .toLowerCase()
        .includes(q) ||
      String(c.business_name ?? "")
        .toLowerCase()
        .includes(q) ||
      String(c.email ?? "")
        .toLowerCase()
        .includes(q) ||
      String(c.phone ?? "")
        .toLowerCase()
        .includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <SectionToolbar
        title="Leads"
        subtitle="Inbound inquiries from your website contact form"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search leads..."
        filters={
          <>
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              count={rows.length}
            >
              All
            </FilterPill>
            {statuses.map((s) => (
              <FilterPill
                key={s.v}
                active={statusFilter === s.v}
                onClick={() => setStatusFilter(s.v)}
                count={rows.filter((r) => r.status === s.v).length}
              >
                {s.label}
              </FilterPill>
            ))}
          </>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={rows.length === 0 ? "No leads yet" : "No matching leads"}
          description="New submissions from your website contact form will show up here."
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((c) => {
            const whatsapp = (c.phone as string)?.replace(/\D/g, "");
            return (
              <div
                key={c.id as string}
                className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{c.name as string}</h3>
                      <StatusBadge status={String(c.status ?? "new")} />
                      {c.business_name ? (
                        <span className="text-xs text-slate-500">
                          · {c.business_name as string}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      {c.email ? <span>{c.email as string}</span> : null}
                      {c.phone ? <span className="tabular-nums">{c.phone as string}</span> : null}
                      <span className="text-slate-400 tabular-nums">
                        {new Date(c.created_at as string).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {whatsapp && (
                      <a
                        href={`https://wa.me/${whatsapp}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                    <select
                      value={String(c.status ?? "new")}
                      onChange={(e) => update.mutate({ id: c.id, status: e.target.value })}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                    >
                      {statuses.map((s) => (
                        <option key={s.v} value={s.v}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <IconBtn
                      onClick={() => setDeletingId(c.id as string)}
                      title="Delete lead"
                      variant="danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>

                {c.project_details ? (
                  <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                    {c.project_details as string}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete lead?"
        description="This contact inquiry will be permanently removed."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}
