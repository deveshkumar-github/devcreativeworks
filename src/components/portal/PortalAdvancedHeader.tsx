import { motion } from "motion/react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Code2,
  Flag,
  Lock,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Video,
  Wallet,
  X,
} from "lucide-react";
import {
  formatINR,
  type DashPage,
  type Installment,
  type MeetSession,
  type PortalTab,
} from "./portal-types";

function CircularGauge({
  pct,
  label,
  sublabel,
  color = "#1565d8",
  trackColor = "rgba(21,101,216,0.12)",
}: {
  pct: number;
  label: string;
  sublabel: string;
  color?: string;
  trackColor?: string;
}) {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white px-3.5 py-3 shadow-xs"
    >
      <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
        <svg className="h-14 w-14 -rotate-90" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r={radius} fill="none" stroke={trackColor} strokeWidth="5.5" />
          <motion.circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - clamped / 100) }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          />
        </svg>
        <span className="absolute text-xs font-bold text-slate-900 tabular-nums">{clamped}%</span>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-900">{label}</div>
        <div className="text-[11px] font-medium text-slate-500 tabular-nums truncate">
          {sublabel}
        </div>
      </div>
    </motion.div>
  );
}

export function ExecutiveHero({
  title,
  logoUrl,
  portalUid,
  description,
  total,
  paidAmount,
  remaining,
  progressPct,
  paymentLocked,
  installments,
  dashboardEnabled,
  scopeDone,
  scopeTotal,
  scopeLocked,
  scopePct,
  launchAt,
  nextMeeting,
  completedMeetingsCount,
  onPayRemaining,
  onPayCustom,
  onPayInstallment,
  onNavigate,
}: {
  title: string;
  logoUrl?: string | null;
  portalUid: string;
  description?: string | null;
  total: number;
  paidAmount: number;
  remaining: number;
  progressPct: number;
  paymentLocked: boolean;
  installments: Installment[];
  dashboardEnabled: boolean;
  scopeDone: number;
  scopeTotal: number;
  scopeLocked: number;
  scopePct: number;
  launchAt: string | null;
  nextMeeting?: MeetSession;
  completedMeetingsCount: number;
  onPayRemaining: () => void;
  onPayCustom: () => void;
  onPayInstallment: (inst: Installment) => void;
  onNavigate: (tab: PortalTab) => void;
}) {
  const nextDue = installments.find((i) => !i.paid);
  const launchDate = launchAt ? new Date(launchAt) : null;
  const validLaunch = launchDate && !isNaN(launchDate.getTime());
  const isLaunched = validLaunch && launchDate!.getTime() <= Date.now();

  const stages = [
    {
      label: "Kickoff",
      detail: dashboardEnabled ? `${scopeTotal} items` : "Active",
      state: "done" as const,
      icon: Flag,
    },
    {
      label: "Development",
      detail: dashboardEnabled ? `${scopePct}% built` : "In progress",
      state:
        !dashboardEnabled || scopePct >= 100
          ? ("done" as const)
          : scopePct > 0
            ? ("active" as const)
            : ("upcoming" as const),
      icon: Code2,
    },
    {
      label: "Review",
      detail:
        scopeLocked > 0
          ? `${scopeLocked} approved`
          : completedMeetingsCount > 0
            ? `${completedMeetingsCount} calls`
            : "Scheduled",
      state:
        scopeLocked > 0 || completedMeetingsCount > 0
          ? scopePct >= 100
            ? ("done" as const)
            : ("active" as const)
          : ("upcoming" as const),
      icon: CheckCircle2,
    },
    {
      label: "Settlement",
      detail: remaining === 0 && total > 0 ? "Paid 100%" : `${progressPct}% paid`,
      state:
        remaining === 0 && total > 0
          ? ("done" as const)
          : paidAmount > 0
            ? ("active" as const)
            : ("upcoming" as const),
      icon: Wallet,
    },
    {
      label: "Launch",
      detail: isLaunched
        ? "Live"
        : validLaunch
          ? launchDate!.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
          : "TBD",
      state: isLaunched
        ? ("done" as const)
        : validLaunch
          ? ("active" as const)
          : ("upcoming" as const),
      icon: Rocket,
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-blue-200/90 bg-gradient-to-br from-[#EAF2FF] via-white to-[#FFF1E6] shadow-sm"
    >
      {/* Top bright gradient accent bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />

      <div className="relative p-4 sm:p-7 space-y-4 sm:space-y-6">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
          {/* Left: Prominent Client Logo + Title + Actions */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-row items-center gap-3.5 sm:gap-4">
              <motion.div
                whileHover={{ scale: 1.06, rotate: -2 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                className="h-16 w-16 sm:h-24 sm:w-24 rounded-2xl bg-white p-2 sm:p-2.5 border-2 border-blue-100 shadow-xs flex items-center justify-center shrink-0"
              >
                {logoUrl ? (
                  <img src={logoUrl} alt={title} className="h-full w-full object-contain" />
                ) : (
                  <div className="h-full w-full rounded-xl bg-gradient-to-br from-[#1565d8] to-[#f97316] flex items-center justify-center text-white">
                    <Sparkles className="h-8 w-8" />
                  </div>
                )}
              </motion.div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {paymentLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      <Lock className="h-3 w-3" /> Payment locked
                    </span>
                  ) : remaining === 0 && total > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <Sparkles className="h-3 w-3" /> Paid in full
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1565d8] ring-1 ring-inset ring-blue-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1565d8] animate-pulse" />
                      Active Workspace
                    </span>
                  )}
                  <span className="max-w-[150px] sm:max-w-[240px] truncate rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 text-[10px] sm:text-[11px] font-mono font-medium text-slate-600">
                    {portalUid}
                  </span>
                </div>

                <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {title}
                </h1>
              </div>
            </div>

            {description ? (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl whitespace-pre-line">
                {description}
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-slate-500 max-w-xl">
                Track project milestones, live deliverables, Google Meet summaries, and client
                referrals in one bright workspace.
              </p>
            )}

            <div className="pt-1 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
              {remaining > 0 && !paymentLocked && (
                <>
                  <motion.button
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={onPayRemaining}
                    className="group inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:brightness-105 tabular-nums"
                  >
                    Pay {formatINR(remaining)}
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform group-hover:translate-x-0.5" />
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={onPayCustom}
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-blue-200 bg-white px-3 sm:px-4 text-xs sm:text-sm font-semibold text-[#1565d8] shadow-2xs transition hover:bg-blue-50/70"
                  >
                    Custom amount
                  </motion.button>
                </>
              )}
              {dashboardEnabled && (
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => onNavigate("dashboard")}
                  className="col-span-2 sm:col-span-1 inline-flex h-10 items-center justify-center rounded-xl border border-orange-200 bg-orange-50/70 px-3.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100/70"
                >
                  Inspect {scopeTotal} deliverables
                </motion.button>
              )}
            </div>
          </div>

          {/* Right: Dual Radial Gauges + Spotlight */}
          <div className="lg:col-span-5 space-y-3">
            <div
              className={`grid gap-2.5 sm:gap-3 ${dashboardEnabled ? "grid-cols-2" : "grid-cols-1"}`}
            >
              <CircularGauge
                pct={progressPct}
                label="Payment"
                sublabel={`${formatINR(paidAmount)} / ${formatINR(total)}`}
                color={progressPct >= 100 ? "#10b981" : "#1565d8"}
                trackColor={progressPct >= 100 ? "rgba(16,185,129,0.14)" : "rgba(21,101,216,0.14)"}
              />
              {dashboardEnabled && (
                <CircularGauge
                  pct={scopePct}
                  label="Build Scope"
                  sublabel={`${scopeDone} / ${scopeTotal} sections`}
                  color={scopePct >= 100 ? "#10b981" : "#f97316"}
                  trackColor={scopePct >= 100 ? "rgba(16,185,129,0.14)" : "rgba(249,115,22,0.16)"}
                />
              )}
            </div>

            {nextMeeting ? (
              <motion.div
                whileHover={{ y: -2 }}
                className="group rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/80 to-sky-50/80 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#3b82f6] text-white flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-105 group-hover:rotate-3">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#1565d8]">
                      Next scheduled call
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {nextMeeting.title}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(nextMeeting.scheduled_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>
                </div>
                {nextMeeting.meet_link ? (
                  <a
                    href={nextMeeting.meet_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-600 transition"
                  >
                    <Video className="h-3.5 w-3.5" /> Join
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate("sessions")}
                    className="inline-flex h-9 shrink-0 items-center rounded-xl border border-blue-200 bg-white px-3 text-xs font-semibold text-[#1565d8] hover:bg-blue-50 transition"
                  >
                    Details
                  </button>
                )}
              </motion.div>
            ) : nextDue && !paymentLocked ? (
              <motion.div
                whileHover={{ y: -2 }}
                className="group rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#2563eb] text-white flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-105 group-hover:-rotate-3">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500">Next milestone due</div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {nextDue.label}
                    </div>
                    <div className="text-xs font-bold text-[#1565d8] tabular-nums">
                      {formatINR(Number(nextDue.amount) || 0)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPayInstallment(nextDue)}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[#1565d8] px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
                >
                  Pay now
                </button>
              </motion.div>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 flex items-center gap-3 text-xs font-medium text-emerald-900">
                <div className="h-9 w-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span>
                  {remaining === 0 && total > 0
                    ? "All project milestones are settled."
                    : "Your portal is synced with live project tracking."}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 5-Step Project Lifecycle Stepper (Swipeable App Cards on Mobile) */}
        <div className="pt-4 sm:pt-5 border-t border-slate-100">
          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:pb-0 sm:grid sm:grid-cols-5">
            {stages.map((st, idx) => {
              const Icon = st.icon;
              const isDone = st.state === "done";
              const isActive = st.state === "active";
              return (
                <motion.div
                  key={st.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * idx }}
                  whileHover={{ y: -3 }}
                  className={`group min-w-[132px] sm:min-w-0 snap-start shrink-0 rounded-2xl border px-3.5 py-3 transition ${
                    isActive
                      ? "border-blue-200 bg-gradient-to-br from-blue-50/90 to-white shadow-2xs"
                      : isDone
                        ? "border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white shadow-2xs"
                        : "border-slate-200/80 bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span
                      className={`h-7 w-7 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-6 ${
                        isDone
                          ? "bg-emerald-500 text-white shadow-2xs"
                          : isActive
                            ? "bg-[#1565d8] text-white shadow-2xs"
                            : "bg-white border border-slate-200 text-slate-400"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-semibold text-slate-900">{st.label}</div>
                  <div
                    className={`text-[11px] font-semibold tabular-nums ${
                      isDone ? "text-emerald-700" : isActive ? "text-[#1565d8]" : "text-slate-500"
                    }`}
                  >
                    {st.detail}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export function PortalCommandModal({
  open,
  query,
  onQueryChange,
  onClose,
  installments,
  pages,
  sessions,
  onSelectTab,
  onPayInstallment,
  paymentLocked,
}: {
  open: boolean;
  query: string;
  onQueryChange: (v: string) => void;
  onClose: () => void;
  installments: Installment[];
  pages: DashPage[];
  sessions: MeetSession[];
  onSelectTab: (tab: PortalTab) => void;
  onPayInstallment: (inst: Installment) => void;
  paymentLocked: boolean;
}) {
  if (!open) return null;

  const q = query.trim().toLowerCase();

  const flatPages: string[] = [];
  const walk = (list: DashPage[]) => {
    for (const p of list) {
      flatPages.push(p.label);
      if (p.children?.length) walk(p.children);
    }
  };
  walk(pages);

  const matchedInst = installments.filter((i) => !q || i.label.toLowerCase().includes(q));
  const matchedPages = flatPages.filter((label) => !q || label.toLowerCase().includes(q));
  const matchedSessions = sessions.filter(
    (s) =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      (s.related_section ?? "").toLowerCase().includes(q),
  );

  return (
    <div
      className="portal-shell fixed inset-0 z-[70] bg-slate-950/35 backdrop-blur-xs flex items-start justify-center pt-[12vh] p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg rounded-2xl border border-blue-100 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
          <Search className="h-4 w-4 text-[#1565d8] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search milestones, pages, or meetings..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 p-1 text-slate-400 hover:text-slate-700"
            aria-label="Close search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {matchedInst.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Payment Milestones
              </div>
              {matchedInst.slice(0, 4).map((inst, idx) => (
                <button
                  key={inst.id || idx}
                  type="button"
                  onClick={() => {
                    if (!inst.paid && !paymentLocked) {
                      onPayInstallment(inst);
                    } else {
                      onSelectTab("overview");
                    }
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-blue-50/70 transition"
                >
                  <span className="font-medium text-slate-800 truncate">{inst.label}</span>
                  <span className="text-slate-500 tabular-nums shrink-0">
                    {formatINR(Number(inst.amount) || 0)} · {inst.paid ? "Paid" : "Pending"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedPages.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Project Deliverables
              </div>
              {matchedPages.slice(0, 6).map((label, idx) => (
                <button
                  key={`${label}-${idx}`}
                  type="button"
                  onClick={() => {
                    onSelectTab("dashboard");
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-blue-50/70 transition"
                >
                  <span className="truncate">{label}</span>
                  <span className="text-[11px] font-medium text-[#1565d8] shrink-0">
                    View in Scope →
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedSessions.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Meet Sessions
              </div>
              {matchedSessions.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelectTab("sessions");
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-blue-50/70 transition"
                >
                  <span className="font-medium text-slate-800 truncate">{s.title}</span>
                  <span className="text-slate-400 tabular-nums shrink-0">
                    {new Date(s.scheduled_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedInst.length === 0 &&
            matchedPages.length === 0 &&
            matchedSessions.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">No matching items found.</p>
            )}
        </div>
      </motion.div>
    </div>
  );
}
