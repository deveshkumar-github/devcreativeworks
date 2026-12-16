import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  adminListAllClientLogos,
  adminListAllPayments,
  adminListAllProjects,
  adminListAllTestimonials,
  adminListContacts,
  adminListReferrals,
} from "@/lib/admin.functions";
import {
  adminGetSiteSettings,
  adminSaveSiteSettings,
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
} from "@/lib/site-settings.functions";
import { adminListClients } from "@/lib/clients.functions";
import { adminListWithdrawals } from "@/lib/withdrawal.functions";
import { useAdminAuth, clearAdminPassword } from "@/lib/use-admin";
import {
  Banknote,
  Briefcase,
  Building2,
  ChevronRight,
  Clock,
  Command,
  ExternalLink,
  Gift,
  Globe,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Star,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useSiteLogo } from "@/lib/use-site-logo";
import { type AdminTab } from "@/components/admin/AdminUI";
import { ClientsTab } from "@/components/admin/ClientsSection";
import { ClientLogosTab, ProjectsTab, TestimonialsTab } from "@/components/admin/ContentSections";
import { PaymentsTab } from "@/components/admin/PaymentsSection";
import { WithdrawalsTab } from "@/components/admin/WithdrawalsSection";
import { EarningsTab } from "@/components/admin/EarningsSection";
import { StackingSectionsAdmin } from "@/components/admin/StackingSectionsAdmin";
import { ContactsTab, OverviewTab, ReferralsTab } from "@/components/admin/OperationsSections";

export const Route = createFileRoute("/admin/")({
  component: AdminPage,
});

type NavItem = {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "workspace" | "homepage" | "content" | "operations";
  badge?: number;
};

function AdminPage() {
  const { authenticated, ready, password } = useAdminAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  useEffect(() => {
    if (ready && !authenticated) navigate({ to: "/admin/login" });
  }, [ready, authenticated, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!ready || !authenticated || !password) return null;

  return (
    <AdminWorkspace
      password={password}
      tab={tab}
      setTab={(next) => {
        setTab(next);
        setMobileOpen(false);
      }}
      mobileOpen={mobileOpen}
      setMobileOpen={setMobileOpen}
      cmdOpen={cmdOpen}
      setCmdOpen={setCmdOpen}
      cmdQuery={cmdQuery}
      setCmdQuery={setCmdQuery}
      onLogout={() => {
        clearAdminPassword();
        navigate({ to: "/admin/login" });
      }}
    />
  );
}

function AdminWorkspace({
  password,
  tab,
  setTab,
  mobileOpen,
  setMobileOpen,
  cmdOpen,
  setCmdOpen,
  cmdQuery,
  setCmdQuery,
  onLogout,
}: {
  password: string;
  tab: AdminTab;
  setTab: (t: AdminTab) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  cmdOpen: boolean;
  setCmdOpen: (v: boolean) => void;
  cmdQuery: string;
  setCmdQuery: (v: string) => void;
  onLogout: () => void;
}) {
  const listProjects = useServerFn(adminListAllProjects);
  const listTests = useServerFn(adminListAllTestimonials);
  const listLogos = useServerFn(adminListAllClientLogos);
  const listPayments = useServerFn(adminListAllPayments);
  const listContacts = useServerFn(adminListContacts);
  const listReferrals = useServerFn(adminListReferrals);
  const listClients = useServerFn(adminListClients);
  const listWithdrawals = useServerFn(adminListWithdrawals);
  const getSite = useServerFn(adminGetSiteSettings);
  const saveSite = useServerFn(adminSaveSiteSettings);
  const qc = useQueryClient();

  const { data: siteSettings } = useQuery({
    queryKey: ["admin-site-settings"],
    queryFn: () => getSite({ data: { password } }),
  });
  const currentSite = siteSettings ?? DEFAULT_SITE_SETTINGS;
  const siteLogoUrl = useSiteLogo();

  const toggleComingSoon = useMutation({
    mutationFn: () =>
      saveSite({
        data: {
          password,
          comingSoonEnabled: !currentSite.comingSoonEnabled,
          headline: currentSite.headline,
          subheadline: currentSite.subheadline,
          logoUrl: currentSite.logoUrl,
          screenshotProtectionEnabled: currentSite.screenshotProtectionEnabled,
        },
      }),
    onSuccess: (saved: SiteSettings) => {
      qc.setQueryData(["admin-site-settings"], saved);
      qc.setQueryData(["site-settings"], saved);
      qc.invalidateQueries({ queryKey: ["admin-site-settings"] });
      qc.invalidateQueries({ queryKey: ["site-settings"] });
      toast.success(
        saved.comingSoonEnabled
          ? "Coming Soon mode ENABLED on `/`"
          : "Coming Soon mode DISABLED — main site is Live!",
      );
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: projects } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: () => listProjects({ data: { password } }),
  });
  const { data: testimonials } = useQuery({
    queryKey: ["admin-test"],
    queryFn: () => listTests({ data: { password } }),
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
  const { data: clients } = useQuery({
    queryKey: ["admin-clients"],
    queryFn: () => listClients({ data: { password } }),
  });
  const { data: withdrawals } = useQuery({
    queryKey: ["admin-withdrawals"],
    queryFn: () => listWithdrawals({ data: { password } }),
  });
  const pendingWithdrawalsCount = (withdrawals ?? []).filter((w) => w.status === "PENDING").length;

  const newLeadsCount = (contacts ?? []).filter((c) => c.status === "new").length;

  const navItems: NavItem[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, group: "workspace" },
    {
      id: "homepage-stacking",
      label: "Stacking Feature Sections",
      icon: Layers,
      group: "homepage",
    },
    {
      id: "projects",
      label: "Projects",
      icon: Briefcase,
      group: "content",
      badge: projects?.length,
    },
    {
      id: "testimonials",
      label: "Testimonials",
      icon: Star,
      group: "content",
      badge: testimonials?.length,
    },
    { id: "logos", label: "Client Logos", icon: Building2, group: "content", badge: logos?.length },
    {
      id: "clients",
      label: "Clients",
      icon: Users,
      group: "operations",
      badge: clients?.length,
    },
    {
      id: "payments",
      label: "Client Portals",
      icon: Wallet,
      group: "operations",
      badge: payments?.length,
    },
    {
      id: "referrals",
      label: "Referrals",
      icon: Gift,
      group: "operations",
      badge: referrals?.length,
    },
    {
      id: "earnings",
      label: "Earnings",
      icon: Banknote,
      group: "operations",
    },
    {
      id: "withdrawals",
      label: "Withdrawal Requests",
      icon: Banknote,
      group: "operations",
      badge: pendingWithdrawalsCount > 0 ? pendingWithdrawalsCount : withdrawals?.length,
    },
    {
      id: "contacts",
      label: "Leads",
      icon: Inbox,
      group: "operations",
      badge: newLeadsCount > 0 ? newLeadsCount : contacts?.length,
    },
  ];

  const activeItem = navItems.find((n) => n.id === tab) ?? navItems[0];

  const groups: Array<{ key: NavItem["group"]; label: string }> = [
    { key: "workspace", label: "Workspace" },
    { key: "homepage", label: "Homepage" },
    { key: "content", label: "Website Content" },
    { key: "operations", label: "Client Operations" },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[linear-gradient(180deg,#022c22_0%,#005E46_58%,#03563E_100%)] text-white border-r border-white/10">
      <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg border border-white/15 bg-white/95 p-1 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src={siteLogoUrl}
              className="h-full w-full object-contain"
              alt="Dev Creative Works"
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate leading-tight">
              Dev Creative
            </div>
            <div className="text-[11px] text-[#8ADFF0] leading-tight">Admin Console</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden h-8 w-8 rounded-lg text-white/70 hover:bg-white/10 flex items-center justify-center"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            setCmdQuery("");
            setCmdOpen(true);
          }}
          className="flex w-full items-center justify-between rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs text-white/80 transition hover:bg-white/15 hover:text-white"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#8ADFF0]" />
            Quick jump...
          </span>
          <kbd className="inline-flex items-center gap-0.5 rounded border border-white/15 bg-black/20 px-1.5 py-0.5 text-[10px] font-medium text-white/75">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((g) => {
          const items = navItems.filter((n) => n.group === g.key);
          return (
            <div key={g.key}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8ADFF0]/75">
                {g.label}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  const isNewLeads = item.id === "contacts" && newLeadsCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                        active
                          ? "bg-[#CBD810] text-[#071B36] font-semibold shadow-sm"
                          : "text-white/80 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? "text-[#071B36]" : "text-[#8ADFF0]/80"}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === "number" && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                            active
                              ? "bg-[#071B36]/15 text-[#071B36]"
                              : isNewLeads
                                ? "bg-[#8ADFF0]/25 text-[#8ADFF0]"
                                : "bg-white/10 text-white/80"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1 shrink-0">
        <Link
          to="/"
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
        >
          <span>View live website</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#8ADFF0]/80" />
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-white/80 hover:bg-red-500/20 hover:text-red-200 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  const filteredCmd = navItems.filter((n) =>
    n.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()),
  );

  return (
    <div className="admin-shell min-h-screen bg-[linear-gradient(180deg,#F4FBF9_0%,#EEF8FF_55%,#F8FAFC_100%)] text-[#071B36] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/40 backdrop-blur-xs flex"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 border-b border-[#005E46]/10 bg-white/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 font-medium hidden sm:inline">Admin</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 hidden sm:inline" />
              <span className="font-semibold text-slate-900 truncate">{activeItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={toggleComingSoon.isPending}
              onClick={() => toggleComingSoon.mutate()}
              title="Toggle Coming Soon mode on main website"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                currentSite.comingSoonEnabled
                  ? "border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              {currentSite.comingSoonEnabled ? (
                <Clock className="h-3.5 w-3.5" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              <span>{currentSite.comingSoonEnabled ? "Coming Soon: ON" : "Site: Live"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCmdQuery("");
                setCmdOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-500 hover:border-slate-300 hover:text-slate-800 transition"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span>Jump to...</span>
              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                ⌘K
              </kbd>
            </button>
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <span className="hidden sm:inline">Live site</span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </Link>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {tab === "overview" && <OverviewTab password={password} onNavigate={setTab} />}
          {tab === "homepage-stacking" && <StackingSectionsAdmin password={password} />}
          {tab === "projects" && <ProjectsTab password={password} />}
          {tab === "testimonials" && <TestimonialsTab password={password} />}
          {tab === "logos" && <ClientLogosTab password={password} />}
          {tab === "clients" && <ClientsTab password={password} />}
          {tab === "payments" && <PaymentsTab password={password} />}
          {tab === "referrals" && <ReferralsTab password={password} />}
          {tab === "earnings" && <EarningsTab password={password} />}
          {tab === "withdrawals" && <WithdrawalsTab password={password} />}
          {tab === "contacts" && <ContactsTab password={password} />}
        </main>
      </div>

      {/* Command Palette Quick Jump */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-start justify-center pt-[15vh] p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to a section..."
                className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-400"
              >
                ESC
              </button>
            </div>
            <div className="p-2 max-h-72 overflow-y-auto">
              {filteredCmd.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No matching sections</p>
              ) : (
                filteredCmd.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setCmdOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition ${
                        tab === item.id
                          ? "bg-slate-100 font-medium text-slate-900"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-slate-400" />
                        {item.label}
                      </span>
                      {typeof item.badge === "number" && (
                        <span className="text-xs text-slate-400 tabular-nums">{item.badge}</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
