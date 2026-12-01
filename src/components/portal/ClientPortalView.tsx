import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Command,
  Copy,
  FileText,
  Gift,
  Info,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Printer,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
  Wallet,
  X,
} from "lucide-react";
import logoAsset from "@/assets/dev-logo.png.asset.json";
import type { ClientPortalData } from "@/lib/payments.functions";
import {
  countPages,
  formatINR,
  type DashNote,
  type DashPage,
  type Installment,
  type MeetSession,
  type PortalTab,
} from "./portal-types";
import { ExecutiveHero, PortalCommandModal } from "./PortalAdvancedHeader";
import {
  LaunchCard,
  LockedPaymentBanner,
  PaymentScheduleCard,
  PaymentSummaryCard,
} from "./PortalOverview";
import { NotesListCard, PortalDashboard } from "./PortalDashboard";
import { PortalSessions } from "./PortalSessions";
import { PortalReferrals } from "./PortalReferrals";
import { PortalJourneyRoadmap } from "./PortalJourneyRoadmap";
import { PaymentProofModal, PaymentProofsCard } from "./PortalPaymentProofs";
import { CustomAmountModal, ImportantNotesModal, QRModal } from "./PortalModals";
import { normalizeJourneyStages } from "@/lib/journey-meta";

export function ClientPortalView({ payment }: { payment: ClientPortalData }) {
  const installments: Installment[] = Array.isArray(payment.installments)
    ? (payment.installments as Installment[])
    : [];
  const sessions: MeetSession[] = Array.isArray(payment.sessions)
    ? (payment.sessions as unknown as MeetSession[])
    : [];
  const launchAt = payment.launch_at || null;
  const whatsappNumber = payment.whatsapp_number || "917013906671";
  const waHref = `https://wa.me/${whatsappNumber.replace(/\D/g, "")}`;

  const total = Number(payment.total_amount) || 0;
  const paidAmount = installments
    .filter((i) => i.paid)
    .reduce((a, b) => a + Number(b.amount || 0), 0);
  const remaining = Math.max(0, total - paidAmount);
  const progressPct = total > 0 ? Math.min(100, Math.round((paidAmount / total) * 100)) : 0;

  const pages = Array.isArray(payment.dashboard_pages)
    ? (payment.dashboard_pages as DashPage[])
    : [];
  const scopeStats = countPages(pages);
  const scopePct =
    scopeStats.total > 0 ? Math.round((scopeStats.done / scopeStats.total) * 100) : 0;

  const [selected, setSelected] = useState<Installment | null>(null);
  const [proofModalInst, setProofModalInst] = useState<Installment | null>(null);
  const [customStep, setCustomStep] = useState<"input" | "qr" | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [copied, setCopied] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const paymentLocked = !!payment.payment_locked;
  const notes: DashNote[] = Array.isArray(payment.dashboard_notes) ? payment.dashboard_notes : [];

  const noteKey = `dcw-notes-agreed-${payment.portal_uid || payment.slug}`;
  const [showNotes, setShowNotes] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (notes.length === 0) return;
    if (!window.localStorage.getItem(noteKey)) setShowNotes(true);
  }, [noteKey, notes.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdQuery("");
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const agreeNotes = () => {
    try {
      window.localStorage.setItem(noteKey, new Date().toISOString());
    } catch {
      /* ignore */
    }
    setShowNotes(false);
  };

  const now = Date.now();
  const upcomingSessions = sessions.filter(
    (s) => new Date(s.scheduled_at).getTime() + (s.duration_minutes || 30) * 60000 > now,
  );
  const completedSessions = sessions
    .filter((s) => new Date(s.scheduled_at).getTime() + (s.duration_minutes || 30) * 60000 <= now)
    .reverse();

  const [tab, setTab] = useState<PortalTab>("all");
  const tabs: Array<{
    id: PortalTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "all", label: "Command Hub", shortLabel: "All", icon: LayoutGrid },
    { id: "overview", label: "Payments", shortLabel: "Pay", icon: Wallet },
    ...(payment.dashboard_enabled
      ? [
          {
            id: "dashboard" as const,
            label: "Deliverables",
            shortLabel: "Scope",
            icon: LayoutDashboard,
          },
        ]
      : []),
    {
      id: "roadmap",
      label: "Journey Roadmap",
      shortLabel: "Journey",
      icon: Route,
    },
    {
      id: "sessions",
      label: "Meetings",
      shortLabel: "Meets",
      icon: Video,
      badge: upcomingSessions.length > 0 ? upcomingSessions.length : undefined,
    },
    {
      id: "notes",
      label: "Terms & Notes",
      shortLabel: "Terms",
      icon: FileText,
      badge: notes.length > 0 ? notes.length : undefined,
    },
    {
      id: "referrals",
      label: "My Referrals",
      shortLabel: "Refer",
      icon: Gift,
    },
  ];

  const activeTabLabel = tabs.find((t) => t.id === tab)?.label ?? "Command Hub";
  const qrAmount = selected ? Number(selected.amount) : Number(customAmount) || 0;
  const showQrModal = (!!selected || customStep === "qr") && qrAmount > 0;

  const openPayRemaining = () => {
    setSelected(null);
    setCustomAmount(String(remaining));
    setCustomStep("qr");
  };

  const openPayCustom = () => {
    setSelected(null);
    setCustomAmount("");
    setCustomStep("input");
  };

  const selectTab = (next: PortalTab) => {
    setTab(next);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-blue-100/90">
      <div className="h-1 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316] shrink-0" />

      {/* Agency Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg border border-blue-100 bg-blue-50/40 p-1 flex items-center justify-center shrink-0">
            <img
              src={logoAsset.url}
              className="h-full w-full object-contain"
              alt="Dev Creative Works"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">Dev Creative Works</div>
            <div className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> Client Portal
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 flex items-center justify-center"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Prominent Client Identity Card */}
      <div className="p-3">
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/60 via-white to-orange-50/40 p-3 flex items-center gap-3">
          <motion.div
            whileHover={{ scale: 1.06, rotate: -3 }}
            className="h-12 w-12 rounded-xl bg-white border border-blue-100 p-1.5 shadow-2xs flex items-center justify-center shrink-0"
          >
            {payment.logo_url ? (
              <img
                src={payment.logo_url}
                alt={payment.title}
                className="h-full w-full object-contain"
              />
            ) : (
              <Sparkles className="h-5 w-5 text-[#1565d8]" />
            )}
          </motion.div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{payment.title}</div>
            <div className="mt-0.5 text-[10px] font-mono text-slate-500 truncate">
              {payment.portal_uid || payment.slug}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Search Trigger */}
      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={() => {
            setCmdQuery("");
            setCmdOpen(true);
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-2 text-xs text-slate-500 transition hover:border-blue-200 hover:bg-blue-50/40 hover:text-slate-800"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#1565d8]" />
            Quick find...
          </span>
          <kbd className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </button>
      </div>

      {/* Left Navigation Menu */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Menu
        </div>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              className={`group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                active ? "text-white" : "text-slate-600 hover:bg-blue-50/70 hover:text-[#1565d8]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="portalSidebarPill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] shadow-xs"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-7 w-7 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3 ${
                    active ? "bg-white/20 text-white" : "bg-blue-50 text-[#1565d8]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{t.label}</span>
              </span>
              {typeof t.badge === "number" && (
                <span
                  className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                    active ? "bg-white/25 text-white" : "bg-[#f97316] text-white"
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Compact Progress Widget */}
        <div className="pt-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
              <span>Payment Progress</span>
              <span className="text-[#1565d8] tabular-nums">{progressPct}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white overflow-hidden border border-blue-100">
              <div
                className={`h-full rounded-full transition-all ${
                  progressPct >= 100
                    ? "bg-emerald-500"
                    : "bg-gradient-to-r from-[#1565d8] to-[#f97316]"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-2 text-[11px] font-medium text-slate-500 tabular-nums">
              {formatINR(paidAmount)} of {formatINR(total)}
            </div>
          </div>
        </div>
      </nav>

      {/* Sidebar Footer Actions */}
      <div className="border-t border-slate-100 p-3 space-y-1.5 shrink-0">
        {notes.length > 0 && (
          <button
            type="button"
            onClick={() => selectTab("notes")}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-blue-50/60 hover:text-[#1565d8] transition"
          >
            <Info className="h-3.5 w-3.5 text-[#1565d8]" /> Project terms &amp; notes ({notes.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-blue-50/60 hover:text-[#1565d8] transition"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" /> Link copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-slate-400" /> Copy portal link
            </>
          )}
        </button>
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-2xs transition"
        >
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp support
        </a>
        <Link
          to="/client-portal"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-700 transition"
        >
          <LogOut className="h-3 w-3" /> Switch portal
        </Link>
      </div>
    </div>
  );

  return (
    <div className="portal-shell min-h-screen bg-[#F7FAFF] text-slate-900 lg:flex">
      {/* ===== DESKTOP LEFT SIDEBAR ===== */}
      <aside className="portal-no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* ===== MOBILE SLIDE-OVER APP DRAWER ===== */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="portal-no-print fixed inset-0 z-50 lg:hidden bg-slate-950/40 backdrop-blur-xs flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="w-[290px] max-w-[85vw] h-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== RIGHT WORKSPACE COLUMN ===== */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top App Bar (Mobile App Header + Desktop Header) */}
        <header className="portal-no-print sticky top-0 z-30 border-b border-blue-100/90 bg-white/95 backdrop-blur-md pt-[env(safe-area-inset-top)]">
          <div className="h-[3px] w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316] lg:hidden" />
          <div className="h-14 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden h-10 w-10 rounded-2xl border border-blue-100 bg-white text-slate-700 flex items-center justify-center hover:bg-blue-50 active:scale-95 transition shrink-0"
                aria-label="Open menu"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              {/* Mobile Client Logo Avatar */}
              <div className="lg:hidden h-9 w-9 rounded-xl border border-blue-100 bg-[#F7FAFF] p-1 flex items-center justify-center shrink-0">
                {payment.logo_url ? (
                  <img
                    src={payment.logo_url}
                    alt={payment.title}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#1565d8]" />
                )}
              </div>

              {/* Mobile 2-line App Title / Desktop Breadcrumb */}
              <div className="min-w-0">
                <div className="lg:hidden text-[10px] font-medium text-slate-400 truncate leading-tight">
                  {payment.title}
                </div>
                <div className="flex items-center gap-1.5 text-sm min-w-0">
                  <span className="text-slate-400 font-medium hidden lg:inline truncate">
                    {payment.title}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 hidden lg:inline shrink-0" />
                  <span className="font-semibold text-slate-900 truncate">{activeTabLabel}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCmdQuery("");
                  setCmdOpen(true);
                }}
                title="Search portal"
                className="lg:hidden h-9 w-9 rounded-xl border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 active:scale-95 transition"
                aria-label="Quick search"
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Print or save PDF summary"
                className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                <Printer className="h-3.5 w-3.5 text-slate-400" />
                <span>Export PDF</span>
              </button>
              {remaining > 0 && !paymentLocked && (
                <button
                  type="button"
                  onClick={openPayRemaining}
                  className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-xl sm:rounded-lg bg-gradient-to-r from-[#1565d8] to-[#2563eb] px-3 text-xs font-semibold text-white shadow-2xs hover:brightness-105 active:scale-95 transition tabular-nums"
                >
                  Pay {formatINR(remaining)}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[calc(env(safe-area-inset-bottom)+152px)] lg:pb-14 space-y-5 sm:space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {tab === "all" && (
                <>
                  <ExecutiveHero
                    title={payment.title}
                    logoUrl={payment.logo_url}
                    portalUid={payment.portal_uid || payment.slug}
                    description={payment.description}
                    total={total}
                    paidAmount={paidAmount}
                    remaining={remaining}
                    progressPct={progressPct}
                    paymentLocked={paymentLocked}
                    installments={installments}
                    dashboardEnabled={!!payment.dashboard_enabled}
                    scopeDone={scopeStats.done}
                    scopeTotal={scopeStats.total}
                    scopeLocked={scopeStats.locked}
                    scopePct={scopePct}
                    launchAt={launchAt}
                    nextMeeting={upcomingSessions[0]}
                    completedMeetingsCount={completedSessions.length}
                    onPayRemaining={openPayRemaining}
                    onPayCustom={openPayCustom}
                    onPayInstallment={(inst) => {
                      setCustomStep(null);
                      setSelected(inst);
                    }}
                    onNavigate={setTab}
                  />

                  {paymentLocked && <LockedPaymentBanner whatsappNumber={whatsappNumber} />}

                  <div className="grid lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7 space-y-6">
                      <PaymentScheduleCard
                        installments={installments}
                        paymentLocked={paymentLocked}
                        onPayInstallment={(inst) => {
                          setCustomStep(null);
                          setSelected(inst);
                        }}
                        onUploadProof={(inst) => setProofModalInst(inst)}
                      />

                      {payment.dashboard_enabled && (
                        <PortalDashboard
                          title={payment.dashboard_title || `${payment.title} Deliverables`}
                          pages={pages}
                          notes={notes}
                          showNotes={false}
                          columns={2}
                        />
                      )}
                    </div>

                    <div className="lg:col-span-5 space-y-6">
                      <button
                        type="button"
                        onClick={() => setTab("roadmap")}
                        className="w-full text-left rounded-2xl border border-blue-100 bg-white p-5 shadow-xs hover:border-blue-300 transition group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1565d8] border border-blue-100 group-hover:scale-105 transition-transform">
                              <Route className="h-4 w-4" />
                            </span>
                            <div>
                              <div className="text-sm font-semibold text-slate-900">
                                5-Stage Journey Roadmap
                              </div>
                              <div className="text-xs text-slate-500">
                                {
                                  normalizeJourneyStages(payment.journey_stages).filter(
                                    (s) => s.status === "completed",
                                  ).length
                                }{" "}
                                of 5 stages completed ·{" "}
                                {
                                  normalizeJourneyStages(payment.journey_stages).filter(
                                    (s) => !s.locked,
                                  ).length
                                }{" "}
                                unlocked
                              </div>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1565d8]">
                            Open <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <div className="mt-3.5 grid grid-cols-5 gap-1.5">
                          {normalizeJourneyStages(payment.journey_stages).map((st) => (
                            <div
                              key={st.key}
                              title={`${st.title} (${st.locked ? "Locked" : st.status})`}
                              className={`h-2 rounded-full transition-colors ${
                                st.status === "completed"
                                  ? "bg-emerald-500"
                                  : !st.locked
                                    ? "bg-blue-500"
                                    : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      </button>

                      <LaunchCard launchAt={launchAt} />

                      <PortalSessions upcoming={upcomingSessions} completed={completedSessions} />
                    </div>
                  </div>
                </>
              )}

              {tab === "overview" && (
                <>
                  <PaymentSummaryCard
                    total={total}
                    paidAmount={paidAmount}
                    remaining={remaining}
                    progressPct={progressPct}
                    paymentLocked={paymentLocked}
                    paidCount={installments.filter((i) => i.paid).length}
                    totalCount={installments.length}
                    onPayRemaining={openPayRemaining}
                    onPayCustom={openPayCustom}
                  />

                  {paymentLocked && <LockedPaymentBanner whatsappNumber={whatsappNumber} />}

                  <PaymentScheduleCard
                    installments={installments}
                    paymentLocked={paymentLocked}
                    onPayInstallment={(inst) => {
                      setCustomStep(null);
                      setSelected(inst);
                    }}
                    onUploadProof={(inst) => setProofModalInst(inst)}
                  />

                  <PaymentProofsCard
                    portalUid={payment.portal_uid || payment.id}
                    initialProofs={payment.payment_proofs ?? []}
                    installments={installments}
                    defaultAmount={remaining}
                  />
                </>
              )}

              {tab === "dashboard" && payment.dashboard_enabled && (
                <PortalDashboard
                  title={payment.dashboard_title || `${payment.title} Deliverables`}
                  pages={pages}
                  notes={notes}
                  showNotes={false}
                  columns={2}
                />
              )}

              {tab === "notes" && <NotesListCard notes={notes} standalone />}

              {tab === "roadmap" && (
                <PortalJourneyRoadmap
                  portalUid={payment.portal_uid || payment.id}
                  initialStages={normalizeJourneyStages(payment.journey_stages)}
                  clientName={payment.title}
                />
              )}

              {tab === "sessions" && (
                <PortalSessions upcoming={upcomingSessions} completed={completedSessions} />
              )}

              {tab === "referrals" && (
                <PortalReferrals
                  portalUid={payment.portal_uid || payment.id}
                  fallbackCode={payment.referral_code}
                  fallbackCreatedAt={payment.referral_created_at}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* ===== MOBILE & TABLET FLOATING PAY PILL ===== */}
      {remaining > 0 && !paymentLocked && (tab === "all" || tab === "overview") && (
        <div className="portal-no-print lg:hidden fixed bottom-[calc(env(safe-area-inset-bottom)+78px)] inset-x-0 z-30 px-3 pointer-events-none">
          <div className="mx-auto max-w-md flex items-center gap-2 rounded-2xl border border-blue-100 bg-white/95 backdrop-blur-md p-1.5 shadow-md pointer-events-auto">
            <button
              type="button"
              onClick={openPayRemaining}
              className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] text-xs font-semibold text-white active:scale-[0.98] transition tabular-nums"
            >
              Pay remaining · {formatINR(remaining)}
            </button>
            <button
              type="button"
              onClick={openPayCustom}
              className="h-10 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-[#1565d8] active:scale-[0.98] transition"
            >
              Custom
            </button>
          </div>
        </div>
      )}

      {/* ===== MOBILE & TABLET FLOATING APP DOCK ===== */}
      <nav
        aria-label="Portal Navigation"
        className="portal-no-print lg:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-1 pointer-events-none"
      >
        <div className="mx-auto max-w-2xl flex items-stretch overflow-x-auto no-scrollbar snap-x h-[62px] rounded-2xl border border-blue-100 bg-white/95 backdrop-blur-md p-1 shadow-lg pointer-events-auto gap-0.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative flex-1 min-w-[56px] snap-start flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold active:scale-95 transition ${
                  active ? "text-[#1565d8]" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="portalMobileDockPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-blue-50/90 border border-blue-100"
                  />
                )}
                <div className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                  <div className="relative">
                    <Icon
                      className={`w-[18px] h-[18px] transition-transform ${
                        active ? "scale-110" : ""
                      }`}
                    />
                    {typeof t.badge === "number" && (
                      <span className="absolute -top-1.5 -right-2 h-4 min-w-4 rounded-full bg-[#f97316] px-1 text-[9px] font-bold text-white flex items-center justify-center tabular-nums">
                        {t.badge}
                      </span>
                    )}
                  </div>
                  <span className="leading-none truncate max-w-full px-0.5">{t.shortLabel}</span>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ===== MODALS ===== */}
      <PortalCommandModal
        open={cmdOpen}
        query={cmdQuery}
        onQueryChange={setCmdQuery}
        onClose={() => setCmdOpen(false)}
        installments={installments}
        pages={pages}
        sessions={sessions}
        onSelectTab={setTab}
        onPayInstallment={(inst) => {
          setCustomStep(null);
          setSelected(inst);
        }}
        paymentLocked={paymentLocked}
      />

      <AnimatePresence>
        {showNotes && notes.length > 0 && (
          <ImportantNotesModal
            key="notes"
            notes={notes}
            projectTitle={payment.title}
            onAgree={agreeNotes}
          />
        )}
        {customStep === "input" && !selected && (
          <CustomAmountModal
            key="custom"
            max={remaining}
            value={customAmount}
            onChange={setCustomAmount}
            onConfirm={() => {
              if (Number(customAmount) > 0) setCustomStep("qr");
            }}
            onClose={() => setCustomStep(null)}
          />
        )}
        {showQrModal && (
          <QRModal
            key="qrmodal"
            portalUid={payment.portal_uid || payment.id}
            installmentId={selected?.id ?? null}
            amount={qrAmount}
            label={selected?.label || "Custom payment"}
            upiId={payment.upi_id || ""}
            upiName={payment.upi_name || "Dev Creative Works"}
            whatsappNumber={whatsappNumber}
            projectTitle={payment.title}
            onClose={() => {
              setSelected(null);
              setCustomStep(null);
            }}
          />
        )}
        {proofModalInst && (
          <PaymentProofModal
            key="proofmodal"
            portalUid={payment.portal_uid || payment.id}
            installment={proofModalInst}
            onClose={() => setProofModalInst(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
