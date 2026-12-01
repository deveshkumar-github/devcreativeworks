import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Copy,
  Users,
  Video,
} from "lucide-react";
import type { MeetSession, SessionSummary } from "./portal-types";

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
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900">
              Google Meet Sessions
            </h2>
            <p className="text-xs text-slate-500">
              Scheduled reviews, meeting links, and call summaries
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

      <div className="mt-5 space-y-5">
        {showUpcoming && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              Upcoming · {upcoming.length}
            </div>
            {upcoming.length === 0 ? (
              <EmptySession label="No upcoming sessions scheduled yet." />
            ) : (
              upcoming.map((s) => <SessionCard key={s.id} s={s} state="upcoming" />)
            )}
          </div>
        )}

        {showCompleted && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              Completed · {completed.length}
            </div>
            {completed.length === 0 ? (
              <EmptySession label="No completed sessions recorded yet." />
            ) : (
              completed.map((s) => <SessionCard key={s.id} s={s} state="completed" />)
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

function SessionCard({ s, state }: { s: MeetSession; state: "upcoming" | "completed" }) {
  const [open, setOpen] = useState(state === "upcoming");
  const [copiedLink, setCopiedLink] = useState(false);
  const d = new Date(s.scheduled_at);
  const summary = s.summary || {};
  const hasSummary = summary && Object.values(summary).some(Boolean);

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
    <div
      className={`rounded-xl border transition ${
        state === "upcoming"
          ? "bg-white border-blue-200/90 shadow-2xs"
          : "bg-slate-50/50 border-slate-200/80"
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full text-left p-3.5 flex items-start gap-3"
      >
        <div
          className={`h-10 w-10 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
            state === "upcoming"
              ? "bg-blue-600 border-blue-600 text-white"
              : "bg-white border-slate-200 text-slate-700"
          }`}
        >
          <span className="text-[9px] uppercase leading-none font-medium opacity-80">
            {d.toLocaleString("en-IN", { month: "short" })}
          </span>
          <span className="text-sm font-semibold leading-tight tabular-nums">{d.getDate()}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-900 text-sm">{s.title}</span>
            <StatusPill
              state={state}
              hasSummary={hasSummary}
              acknowledged={!!s.client_acknowledged}
            />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400" />
              {d.toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit" })} ·{" "}
              {s.duration_minutes || 30}m
            </span>
            {s.related_section && (
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                {s.related_section}
              </span>
            )}
          </div>
        </div>

        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-3.5 pb-3.5 pt-3 border-t border-slate-100 space-y-3">
              {s.agenda && (
                <div>
                  <div className="text-[11px] font-medium text-slate-500 mb-1 inline-flex items-center gap-1">
                    <ClipboardList className="w-3.5 h-3.5 text-slate-400" /> Agenda
                  </div>
                  <div className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                    {s.agenda}
                  </div>
                </div>
              )}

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

              {state === "upcoming" && s.meet_link && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <a
                    href={s.meet_link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white shadow-2xs hover:bg-emerald-700 transition"
                  >
                    <Video className="w-3.5 h-3.5" /> Join Google Meet
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(s.meet_link!);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1500);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" /> Copy link
                      </>
                    )}
                  </button>
                </div>
              )}

              {state === "completed" && hasSummary && (
                <div className="rounded-xl bg-white border border-slate-200/80 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">Session summary</span>
                    {s.client_acknowledged && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Acknowledged
                      </span>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {fields.map(([k, label]) =>
                      summary[k] ? (
                        <div
                          key={k}
                          className="rounded-lg bg-slate-50/80 border border-slate-100 p-2.5"
                        >
                          <div className="text-[11px] font-semibold text-slate-700">{label}</div>
                          <div className="text-xs leading-relaxed text-slate-600 whitespace-pre-line mt-0.5">
                            {summary[k]}
                          </div>
                        </div>
                      ) : null,
                    )}
                  </div>
                </div>
              )}

              {state === "completed" && !hasSummary && (
                <div className="text-xs text-slate-400 italic">
                  Summary notes will be added shortly.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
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
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ring-blue-200/70">
        Scheduled
      </span>
    );
  }
  if (acknowledged) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ring-emerald-200/70">
        Acknowledged
      </span>
    );
  }
  if (hasSummary) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-medium">
        Summary added
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-medium">
      Completed
    </span>
  );
}
