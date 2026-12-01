import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Users,
  Video,
} from "lucide-react";
import type { MeetSession, SessionSummary } from "./portal-types";

const COVER_GRADIENTS = [
  "from-[#1565d8] via-[#2563eb] to-[#7c3aed]",
  "from-[#0284c7] via-[#1565d8] to-[#4f46e5]",
  "from-[#2563eb] via-[#6366f1] to-[#f97316]",
  "from-[#0f766e] via-[#0284c7] to-[#1565d8]",
];

export function PortalSessions({
  upcoming,
  completed,
}: {
  upcoming: MeetSession[];
  completed: MeetSession[];
}) {
  const [view, setView] = useState<"all" | "upcoming" | "completed">("all");

  const showUpcoming = view === "all" || view === "upcoming";
  const showCompleted = view === "all" || view === "completed";

  return (
    <section className="group rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#3b82f6] text-white shadow-xs flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 group-hover:-rotate-3">
            <Video className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900">
              Google Meet Sessions
            </h2>
            <p className="text-xs text-slate-500">
              Scheduled project reviews, meeting links, and call summaries
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start sm:self-auto">
          {(
            [
              { id: "all", label: "All", count: upcoming.length + completed.length },
              { id: "upcoming", label: "Upcoming", count: upcoming.length },
              { id: "completed", label: "Done", count: completed.length },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                view === item.id
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>{item.label}</span>
              <span className="text-[11px] text-slate-400 tabular-nums">{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-6">
        {showUpcoming && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              Upcoming · {upcoming.length}
            </div>
            {upcoming.length === 0 ? (
              <EmptySession label="No upcoming sessions scheduled yet." />
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
                {upcoming.map((s, idx) => (
                  <SessionCard key={s.id} s={s} state="upcoming" index={idx} />
                ))}
              </div>
            )}
          </div>
        )}

        {showCompleted && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              Completed · {completed.length}
            </div>
            {completed.length === 0 ? (
              <EmptySession label="No completed sessions recorded yet." />
            ) : (
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
                {completed.map((s, idx) => (
                  <SessionCard key={s.id} s={s} state="completed" index={idx} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function EmptySession({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-500">
      {label}
    </div>
  );
}

function SessionCard({
  s,
  state,
  index,
}: {
  s: MeetSession;
  state: "upcoming" | "completed";
  index: number;
}) {
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const d = new Date(s.scheduled_at);
  const summary = s.summary || {};
  const hasSummary = summary && Object.values(summary).some(Boolean);
  const coverGradient =
    state === "upcoming"
      ? COVER_GRADIENTS[index % COVER_GRADIENTS.length]
      : "from-slate-700 via-slate-800 to-slate-900";

  const dateLabel = d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeLabel = `${d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  })} · ${s.duration_minutes || 30}m`;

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
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col overflow-hidden rounded-2xl border border-blue-100/90 bg-white shadow-xs hover:border-blue-200 hover:shadow-sm transition"
    >
      {/* Gradient Cover with Provided Title */}
      <div className={`relative overflow-hidden bg-gradient-to-br ${coverGradient} p-4 text-white`}>
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
        <div className="pointer-events-none absolute -left-6 -bottom-8 h-24 w-24 rounded-full bg-white/10 blur-xl" />

        <div className="relative flex items-center justify-between gap-2">
          <StatusPill
            state={state}
            hasSummary={hasSummary}
            acknowledged={!!s.client_acknowledged}
          />
          {s.related_section && (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs truncate max-w-[140px]">
              {s.related_section}
            </span>
          )}
        </div>

        <div className="relative mt-4 flex items-end justify-between gap-3">
          <h3 className="text-base font-bold leading-snug text-white line-clamp-2">{s.title}</h3>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
            <Video className="h-4 w-4 text-white" />
          </span>
        </div>
      </div>

      {/* Card Body: Title, Date & Time, Description, Join Meeting */}
      <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
        <div className="space-y-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">{s.title}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#1565d8]" />
                {dateLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-orange-500" />
                {timeLabel}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#F7FAFF] px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Description
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 whitespace-pre-line">
              {s.agenda?.trim() || "Scheduled project review & discussion session."}
            </p>
          </div>

          {s.participants && s.participants.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              {s.participants.map((person) => (
                <span
                  key={person}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                  {person}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2.5 pt-1">
          {s.meet_link ? (
            <div className="flex items-center gap-2">
              <a
                href={s.meet_link}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-white shadow-2xs transition ${
                  state === "upcoming"
                    ? "bg-gradient-to-r from-[#1565d8] to-[#2563eb] hover:brightness-105"
                    : "bg-slate-800 hover:bg-slate-700"
                }`}
              >
                <Video className="w-3.5 h-3.5" /> Join Meeting
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(s.meet_link!);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1500);
                }}
                title="Copy meeting link"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-center text-[11px] text-slate-500">
              Meeting link will be shared before the call.
            </div>
          )}

          {state === "completed" && hasSummary && (
            <div className="border-t border-slate-100 pt-2">
              <button
                type="button"
                onClick={() => setSummaryOpen((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-[#1565d8] hover:text-blue-700 py-1"
              >
                <span>Call Summary</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${summaryOpen ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence initial={false}>
                {summaryOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      {s.client_acknowledged && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Acknowledged
                        </div>
                      )}
                      {fields.map(([k, label]) =>
                        summary[k] ? (
                          <div key={k}>
                            <div className="text-[11px] font-semibold text-slate-700">{label}</div>
                            <div className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                              {summary[k]}
                            </div>
                          </div>
                        ) : null,
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function StatusPill({
  state,
  hasSummary,
  acknowledged,
}: {
  state: "upcoming" | "completed";
  hasSummary: boolean;
  acknowledged: boolean;
}) {
  if (state === "upcoming") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
        Upcoming
      </span>
    );
  }
  if (acknowledged) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-100 backdrop-blur-xs">
        Acknowledged
      </span>
    );
  }
  if (hasSummary) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
        Summary added
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-xs">
      Completed
    </span>
  );
}
