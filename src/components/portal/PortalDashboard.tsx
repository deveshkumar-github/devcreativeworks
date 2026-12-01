import { useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Info,
  LayoutDashboard,
  Lock,
  Search,
  X,
} from "lucide-react";
import { countPages, type DashNote, type DashPage } from "./portal-types";

export function PortalDashboard({
  title,
  pages,
  notes,
  showNotes = true,
  columns = 1,
}: {
  title: string;
  pages: DashPage[];
  notes: DashNote[];
  showNotes?: boolean;
  columns?: 1 | 2;
}) {
  const { done, total, locked } = countPages(pages);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const [filter, setFilter] = useState<"all" | "done" | "pending" | "locked">("all");
  const [search, setSearch] = useState("");
  const [expandSeed, setExpandSeed] = useState<{ open: boolean; v: number }>({ open: true, v: 0 });

  const visiblePages = pages.filter((p) => matchesFilter(p, filter, search));

  return (
    <div className="space-y-5">
      <section className="group rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#1565d8] to-[#3b82f6] text-white shadow-xs flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 group-hover:rotate-3">
              <LayoutDashboard className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {title}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {done} of {total} deliverables completed{locked > 0 ? ` · ${locked} approved` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">{pct}%</span>
          </div>
        </div>

        <div className="mt-4 h-2 rounded-full bg-slate-100 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className={`h-full rounded-full ${pct >= 100 ? "bg-emerald-500" : "bg-blue-600"}`}
          />
        </div>

        {pages.length > 0 && (
          <div className="mt-5 pt-5 border-t border-slate-100">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "done", label: "Done" },
                    { id: "pending", label: "In Progress" },
                    { id: "locked", label: "Approved" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      filter === f.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-48">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter deliverables..."
                    className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label="Clear filter"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setExpandSeed((s) => ({ open: !s.open, v: s.v + 1 }))}
                  title={expandSeed.open ? "Collapse all" : "Expand all"}
                  className="portal-no-print inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 shrink-0"
                >
                  {expandSeed.open ? (
                    <ChevronsDownUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronsUpDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {visiblePages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-xs text-slate-400">
                No matching pages or features.
              </div>
            ) : (
              <div className={`grid gap-3 ${columns === 2 ? "md:grid-cols-2" : "grid-cols-1"}`}>
                {visiblePages.map((p, i) => (
                  <SectionModuleCard
                    key={`${p.id || i}-${expandSeed.v}`}
                    page={p}
                    defaultOpen={expandSeed.open}
                    filter={filter}
                    search={search}
                  />
                ))}
              </div>
            )}

            <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
              <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>
                An <span className="font-medium text-amber-700">Approved</span> lock badge indicates
                the section has been reviewed and finalized.
              </span>
            </div>
          </div>
        )}
      </section>

      {showNotes && notes.length > 0 && <NotesListCard notes={notes} />}
    </div>
  );
}

function SectionModuleCard({
  page,
  defaultOpen,
  filter,
  search,
}: {
  page: DashPage;
  defaultOpen: boolean;
  filter: "all" | "done" | "pending" | "locked";
  search: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const hasKids = !!page.children?.length;
  const stats = countPages([page]);

  return (
    <div
      className={`rounded-xl border transition ${
        page.locked
          ? "bg-amber-50/60 border-amber-200/90"
          : page.checked
            ? "bg-emerald-50/30 border-emerald-200/80"
            : "bg-slate-50/50 border-slate-200/80"
      }`}
    >
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        {hasKids ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="h-5 w-5 flex items-center justify-center text-slate-400 hover:text-slate-800 shrink-0"
            aria-label={open ? "Collapse section" : "Expand section"}
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? "" : "-rotate-90"}`} />
          </button>
        ) : (
          <span className="w-5 shrink-0 flex items-center justify-center">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
          </span>
        )}

        <div
          className={`h-4 w-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
            page.checked
              ? "bg-emerald-500 border-emerald-500 text-white"
              : "border-slate-300 bg-white"
          }`}
        >
          {page.checked && <Check className="w-3 h-3" strokeWidth={3} />}
        </div>

        <span
          className={`text-sm flex-1 min-w-0 truncate ${
            page.locked
              ? "text-amber-950 font-semibold"
              : page.checked
                ? "text-slate-900 font-semibold"
                : "text-slate-800 font-medium"
          }`}
        >
          {page.label}
        </span>

        {hasKids && (
          <span className="rounded-md bg-white border border-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums shrink-0">
            {stats.done}/{stats.total}
          </span>
        )}

        {page.locked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200/80 shrink-0">
            <Lock className="w-3 h-3" /> Approved
          </span>
        )}
      </div>

      {hasKids && open && (
        <ul className="border-t border-slate-200/60 bg-white/80 rounded-b-xl px-3 py-2 space-y-1">
          {page.children!.map((c, i) => (
            <NestedPageRow key={c.id || i} page={c} depth={0} filter={filter} search={search} />
          ))}
        </ul>
      )}
    </div>
  );
}

function NestedPageRow({
  page,
  depth,
  filter,
  search,
}: {
  page: DashPage;
  depth: number;
  filter: "all" | "done" | "pending" | "locked";
  search: string;
}) {
  const [open, setOpen] = useState(true);
  if (!matchesFilter(page, filter, search)) return null;
  const hasKids = !!page.children?.length;

  return (
    <li>
      <div
        className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition ${
          page.locked
            ? "bg-amber-50/80 text-amber-950"
            : page.checked
              ? "text-slate-800"
              : "text-slate-600"
        }`}
        style={{ marginLeft: depth * 14 }}
      >
        {hasKids ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="h-4 w-4 flex items-center justify-center text-slate-400 shrink-0"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${open ? "" : "-rotate-90"}`}
            />
          </button>
        ) : null}

        <div
          className={`h-3.5 w-3.5 rounded flex items-center justify-center shrink-0 border ${
            page.checked
              ? "bg-emerald-500 border-emerald-500 text-white"
              : "border-slate-300 bg-white"
          }`}
        >
          {page.checked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
        </div>

        <span className="flex-1 min-w-0 truncate font-medium">{page.label}</span>

        {page.locked && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 shrink-0">
            <Lock className="w-2.5 h-2.5" /> Approved
          </span>
        )}
      </div>

      {hasKids && open && (
        <ul className="mt-1 space-y-1">
          {page.children!.map((c, i) => (
            <NestedPageRow
              key={c.id || i}
              page={c}
              depth={depth + 1}
              filter={filter}
              search={search}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function NotesListCard({
  notes,
  standalone = false,
}: {
  notes: DashNote[];
  standalone?: boolean;
}) {
  const [expanded, setExpanded] = useState(true);
  const isOpen = standalone ? true : expanded;

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs">
      <button
        type="button"
        onClick={() => {
          if (!standalone) setExpanded(!expanded);
        }}
        className={`w-full flex items-center justify-between gap-2 text-left ${
          standalone ? "cursor-default" : ""
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 text-[#1565d8] flex items-center justify-center shrink-0">
            <Info className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">Project Terms &amp; Notes</h3>
            <p className="text-xs text-slate-500">
              {notes.length} {notes.length === 1 ? "guideline" : "guidelines"}
            </p>
          </div>
        </div>
        {!standalone && (
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {isOpen && notes.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
          No project terms or guidelines have been added yet.
        </div>
      ) : null}

      {isOpen && notes.length > 0 && (
        <ol className="mt-4 space-y-2.5">
          {notes.map((n, i) => {
            const warn = n.tone === "warning";
            return (
              <li
                key={i}
                className={`rounded-xl border p-3.5 flex gap-3 ${
                  warn ? "bg-amber-50/70 border-amber-200" : "bg-slate-50/70 border-slate-200/80"
                }`}
              >
                <div
                  className={`h-6 w-6 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold ${
                    warn
                      ? "bg-amber-500 text-white"
                      : "bg-white border border-slate-200 text-slate-700"
                  }`}
                >
                  {warn ? <AlertTriangle className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <div className="min-w-0">
                  {n.title && (
                    <div
                      className={`text-xs font-semibold ${
                        warn ? "text-amber-950" : "text-slate-900"
                      }`}
                    >
                      {n.title}
                    </div>
                  )}
                  <div
                    className={`text-xs leading-relaxed mt-0.5 whitespace-pre-line ${
                      warn ? "text-amber-900/90" : "text-slate-600"
                    }`}
                  >
                    {n.body}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function matchesFilter(
  page: DashPage,
  filter: "all" | "done" | "pending" | "locked",
  search: string,
): boolean {
  const q = search.trim().toLowerCase();
  const selfStatus =
    filter === "all" ||
    (filter === "done" && !!page.checked) ||
    (filter === "pending" && !page.checked) ||
    (filter === "locked" && !!page.locked);
  const selfSearch = !q || page.label.toLowerCase().includes(q);
  if (selfStatus && selfSearch) return true;
  return !!page.children?.some((c) => matchesFilter(c, filter, search));
}
