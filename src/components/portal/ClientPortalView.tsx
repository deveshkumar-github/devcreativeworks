import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Command,
  Copy,
  Gift,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { useSiteLogo } from "@/lib/use-site-logo";
import type { ClientPortalData } from "@/lib/payments.functions";
import {
  countPages,
  formatINR,
  type DashPage,
  type Installment,
  type MeetSession,
  type PortalTab,
} from "./portal-types";
import { ExecutiveHero, PortalCommandModal } from "./PortalAdvancedHeader";
import {
  DiscountCodeCard,
  LockedPaymentBanner,
  PaymentScheduleCard,
  PaymentSummaryCard,
  TopBarLaunchCountdown,
} from "./PortalOverview";
import { getActiveDiscountMeta, type AppliedDiscount } from "@/lib/discount.functions";
import { PortalDashboard } from "./PortalDashboard";
import { PortalSessions } from "./PortalSessions";
import { PortalReferrals } from "./PortalReferrals";
import { PaymentProofModal } from "./PortalPaymentProofs";
import { findLatestProofForInstallment, useClientPaymentProofs } from "./use-client-payment-proofs";
import { CustomAmountModal, QRModal } from "./PortalModals";
import { PortalWelcomeSplash } from "./PortalWelcomeSplash";
import { PortalCaptureGuard } from "./PortalCaptureGuard";
import { PortalAdvanceGate } from "./PortalAdvanceGate";

export function ClientPortalView({ payment }: { payment: ClientPortalData }) {
  const siteLogoUrl = useSiteLogo();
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
  const [appliedDiscount, setAppliedDiscount] = useState<AppliedDiscount | null>(null);
  const [customStep, setCustomStep] = useState<"input" | "qr" | null>(null);

  const fetchDiscountMeta = useServerFn(getActiveDiscountMeta);
  const { data: discountMeta } = useQuery({
    queryKey: ["discount-availability"],
    queryFn: () => fetchDiscountMeta(),
    refetchInterval: 30000,
  });
  const [customAmount, setCustomAmount] = useState("");
  const [copied, setCopied] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState<boolean>(!!payment.welcome_new_mode);
  const handleWelcomeDone = useCallback(() => setShowWelcome(false), []);

  const paymentLocked = !!payment.payment_locked;
  const { proofs, refetch: refetchProofs } = useClientPaymentProofs(
    payment.portal_uid || payment.id,
    payment.payment_proofs ?? [],
    payment.proofs_reset_at ?? null,
  );

  const advanceInst =
    installments.find((i) => i.label.toLowerCase().includes("advance")) ?? installments[0] ?? null;
  const advanceLatestProof = advanceInst
    ? findLatestProofForInstallment(proofs, advanceInst)
    : undefined;
  const advancePaid = !advanceInst
    ? true
    : !!advanceInst.paid || advanceLatestProof?.status === "verified";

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
      id: "sessions",
      label: "Meetings",
      shortLabel: "Meets",
      icon: Video,
      badge: upcomingSessions.length > 0 ? upcomingSessions.length : undefined,
    },
    {
      id: "referrals",
      label: "My Referrals",
      shortLabel: "Refer",
      icon: Gift,
    },
    {
      id: "earnings",
      label: "Earnings",
      shortLabel: "Earn",
      icon: Wallet,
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
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-blue-100/90">
      <div className="h-1 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316] shrink-0" />

      {/* Agency Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg border border-blue-100 bg-blue-50/40 p-1 flex items-center justify-center shrink-0">
            <img
              src={siteLogoUrl}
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
          const isReferrals = t.id === "referrals";
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              className={`group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? "text-white"
                  : isReferrals
                    ? "border border-orange-200/80 bg-gradient-to-r from-orange-50/90 via-pink-50/75 to-amber-50/90 text-orange-700 hover:border-orange-300"
                    : "text-slate-600 hover:bg-blue-50/70 hover:text-[#1565d8]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="portalSidebarPill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className={`absolute inset-0 rounded-xl shadow-xs ${
                    isReferrals
                      ? "bg-gradient-to-r from-[#f97316] via-[#ec4899] to-[#8b5cf6]"
                      : "bg-gradient-to-r from-[#1565d8] to-[#2563eb]"
                  }`}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-7 w-7 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3 ${
                    active
                      ? "bg-white/20 text-white"
                      : isReferrals
                        ? "bg-gradient-to-br from-[#f97316] to-[#ec4899] text-white shadow-2xs"
                        : "bg-blue-50 text-[#1565d8]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{t.label}</span>
              </span>
              {isReferrals ? (
                <span
                  className={`relative z-10 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                    active
                      ? "bg-white/25 text-white"
                      : "bg-gradient-to-r from-[#f97316] to-[#ec4899] text-white shadow-2xs"
                  }`}
                >
                  <Sparkles className="h-2.5 w-2.5" /> Perks
                </span>
              ) : (
                typeof t.badge === "number" && (
                  <span
                    className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      active ? "bg-white/25 text-white" : "bg-[#f97316] text-white"
                    }`}
                  >
                    {t.badge}
                  </span>
                )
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
          className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-medium text-slate-500 hover:bg-rose-50/70 hover:text-rose-600 transition"
        >
          <LogOut className="h-3 w-3" /> Logout
        </Link>
      </div>
    </div>
  );

  if (!advancePaid && advanceInst) {
    return (
      <PortalCaptureGuard portalLabel={payment.title}>
        <PortalAdvanceGate
          projectTitle={payment.title}
          logoUrl={payment.logo_url}
          portalUid={payment.portal_uid || payment.slug}
          advanceInstallment={advanceInst}
          latestProof={advanceLatestProof}
          whatsappNumber={whatsappNumber}
          paymentLocked={paymentLocked}
          onPayAdvance={() => {
            setCustomStep(null);
            setSelected(advanceInst);
          }}
          onUploadScreenshot={() => setProofModalInst(advanceInst)}
          onRefreshStatus={async () => {
            await refetchProofs();
          }}
        />

        <AnimatePresence>
          {selected && (
            <QRModal
              key="advance-qrmodal"
              portalUid={payment.portal_uid || payment.id}
              installmentId={selected.id ?? null}
              amount={Number(selected.amount) || 0}
              label={selected.label}
              upiId={payment.upi_id || ""}
              upiName={payment.upi_name || "Dev Creative Works"}
              upiQrUrl={payment.upi_qr_url || ""}
              whatsappNumber={whatsappNumber}
              projectTitle={payment.title}
              hasActiveDiscounts={!!discountMeta?.hasActiveCodes}
              initialAppliedDiscount={appliedDiscount}
              onAppliedDiscountChange={setAppliedDiscount}
              doneLabel="Request Access"
              onClose={() => setSelected(null)}
            />
          )}
          {proofModalInst && (
            <PaymentProofModal
              key="advance-proofmodal"
              portalUid={payment.portal_uid || payment.id}
              installment={proofModalInst}
              submitLabel="Upload Screenshot & Request Access"
              onClose={() => setProofModalInst(null)}
            />
          )}
        </AnimatePresence>
      </PortalCaptureGuard>
    );
  }

  return (
    <PortalCaptureGuard portalLabel={payment.title}>
      <div className="portal-shell min-h-screen bg-[#F7FAFF] text-slate-900 lg:flex">
        <AnimatePresence>
          {showWelcome && (
            <PortalWelcomeSplash
              key="portal-welcome-splash"
              businessName={payment.title}
              logoUrl={payment.logo_url}
              onDone={handleWelcomeDone}
            />
          )}
        </AnimatePresence>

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
                className="w-[290px] max-w-[85vw] h-full rounded-r-3xl overflow-hidden shadow-2xl"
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
                <TopBarLaunchCountdown launchAt={launchAt} variant="desktop" />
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
            <TopBarLaunchCountdown launchAt={launchAt} variant="mobile" />
          </header>

          {/* Main Content */}
          <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-[calc(env(safe-area-inset-bottom)+92px)] lg:pb-14 space-y-5 sm:space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-5 sm:space-y-6"
              >
                {tab !== "all" && (
                  <div className="lg:hidden flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => selectTab("all")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs active:scale-95 transition hover:text-[#1565d8]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Command Hub
                    </button>
                  </div>
                )}

                {tab === "all" && (
                  <>
                    {/* Mobile Quick-Jump Bento Navigation */}
                    <div className="lg:hidden grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => selectTab("overview")}
                        className="flex items-center gap-2.5 rounded-2xl border border-blue-100 bg-white p-3 text-left shadow-2xs active:scale-[0.98] transition"
                      >
                        <span className="h-9 w-9 rounded-xl bg-blue-50 text-[#1565d8] flex items-center justify-center shrink-0">
                          <Wallet className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900">Payments</div>
                          <div className="text-[11px] text-slate-500 tabular-nums truncate">
                            {remaining > 0 ? `${formatINR(remaining)} left` : "Settled 100%"}
                          </div>
                        </div>
                      </button>

                      {payment.dashboard_enabled && (
                        <button
                          type="button"
                          onClick={() => selectTab("dashboard")}
                          className="flex items-center gap-2.5 rounded-2xl border border-blue-100 bg-white p-3 text-left shadow-2xs active:scale-[0.98] transition"
                        >
                          <span className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                            <LayoutDashboard className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900">Deliverables</div>
                            <div className="text-[11px] text-slate-500 tabular-nums truncate">
                              {scopePct}% complete
                            </div>
                          </div>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => selectTab("sessions")}
                        className="flex items-center gap-2.5 rounded-2xl border border-blue-100 bg-white p-3 text-left shadow-2xs active:scale-[0.98] transition"
                      >
                        <span className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Video className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900">Meetings</div>
                          <div className="text-[11px] text-slate-500 tabular-nums truncate">
                            {upcomingSessions.length > 0
                              ? `${upcomingSessions.length} upcoming`
                              : "View schedule"}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectTab("referrals")}
                        className={`flex items-center gap-2.5 rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50 via-pink-50/70 to-amber-50 p-3 text-left shadow-2xs active:scale-[0.98] transition ${
                          !payment.dashboard_enabled ? "col-span-2" : ""
                        }`}
                      >
                        <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ec4899] text-white flex items-center justify-center shrink-0 shadow-2xs">
                          <Gift className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-orange-800 flex items-center gap-1">
                            My Referrals <Sparkles className="h-3 w-3 text-pink-500 shrink-0" />
                          </div>
                          <div className="text-[11px] font-medium text-orange-700/80 truncate">
                            Rewards &amp; Perks
                          </div>
                        </div>
                      </button>
                    </div>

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
                      scopePct={scopePct}
                      nextMeeting={upcomingSessions[0]}
                      onPayRemaining={openPayRemaining}
                      onPayCustom={openPayCustom}
                      onPayInstallment={(inst) => {
                        setCustomStep(null);
                        setSelected(inst);
                      }}
                      onNavigate={selectTab}
                    />

                    {paymentLocked && <LockedPaymentBanner whatsappNumber={whatsappNumber} />}

                    <div className="grid lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-7 space-y-6">
                        <PaymentScheduleCard
                          installments={installments}
                          proofs={proofs}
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
                            notes={[]}
                            showNotes={false}
                            columns={2}
                          />
                        )}
                      </div>

                      <div className="lg:col-span-5 space-y-6">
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

                    {discountMeta?.hasActiveCodes && remaining > 0 && !paymentLocked && (
                      <DiscountCodeCard
                        payableAmount={remaining}
                        appliedDiscount={appliedDiscount}
                        onApply={setAppliedDiscount}
                        onClear={() => setAppliedDiscount(null)}
                      />
                    )}

                    <PaymentScheduleCard
                      installments={installments}
                      proofs={proofs}
                      paymentLocked={paymentLocked}
                      onPayInstallment={(inst) => {
                        setCustomStep(null);
                        setSelected(inst);
                      }}
                      onUploadProof={(inst) => setProofModalInst(inst)}
                    />
                  </>
                )}

                {tab === "dashboard" && payment.dashboard_enabled && (
                  <PortalDashboard
                    title={payment.dashboard_title || `${payment.title} Deliverables`}
                    pages={pages}
                    notes={[]}
                    showNotes={false}
                    columns={2}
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
                    section="referrals"
                  />
                )}

                {tab === "earnings" && (
                  <PortalReferrals
                    portalUid={payment.portal_uid || payment.id}
                    fallbackCode={payment.referral_code}
                    fallbackCreatedAt={payment.referral_created_at}
                    section="earnings"
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* ===== MOBILE & TABLET BOTTOM APP DOCK ===== */}
        <nav
          aria-label="Portal Navigation"
          className="portal-no-print lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-1.5 pointer-events-none"
        >
          <div className="mx-auto max-w-md grid grid-flow-col auto-cols-fr items-stretch h-[64px] rounded-2xl border border-blue-100/90 bg-white/95 backdrop-blur-md p-1 shadow-xl pointer-events-auto gap-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              const isReferrals = t.id === "referrals";
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTab(t.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold active:scale-95 transition ${
                    active
                      ? isReferrals
                        ? "text-orange-600"
                        : "text-[#1565d8]"
                      : isReferrals
                        ? "text-orange-600/90 hover:text-orange-700"
                        : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="portalMobileDockPill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className={`absolute inset-0 rounded-xl border ${
                        isReferrals
                          ? "bg-gradient-to-br from-orange-50 via-pink-50 to-amber-50 border-orange-200"
                          : "bg-blue-50/90 border-blue-100"
                      }`}
                    />
                  )}
                  <div className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                    <div className="relative">
                      <Icon
                        className={`w-[18px] h-[18px] transition-transform ${
                          active ? "scale-110" : ""
                        }`}
                      />
                      {isReferrals && (
                        <span className="absolute -top-1 -right-1.5 h-2 w-2 rounded-full bg-gradient-to-r from-[#f97316] to-[#ec4899] ring-2 ring-white animate-pulse" />
                      )}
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
          onSelectTab={selectTab}
          onPayInstallment={(inst) => {
            setCustomStep(null);
            setSelected(inst);
          }}
          paymentLocked={paymentLocked}
        />

        <AnimatePresence>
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
              upiQrUrl={payment.upi_qr_url || ""}
              whatsappNumber={whatsappNumber}
              projectTitle={payment.title}
              hasActiveDiscounts={!!discountMeta?.hasActiveCodes}
              initialAppliedDiscount={appliedDiscount}
              onAppliedDiscountChange={setAppliedDiscount}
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
    </PortalCaptureGuard>
  );
}
