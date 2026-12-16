import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy, Search, X, AlertTriangle, Loader2 } from "lucide-react";

export type AdminTab =
  | "overview"
  | "homepage-stacking"
  | "projects"
  | "testimonials"
  | "logos"
  | "clients"
  | "payments"
  | "referrals"
  | "earnings"
  | "withdrawals"
  | "contacts";

export function SectionToolbar({
  title,
  subtitle,
  action,
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  search?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
}) {
  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
      </div>

      {(onSearchChange || filters) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {filters && <div className="flex flex-wrap items-center gap-1.5">{filters}</div>}
          {onSearchChange && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-[#071B36] placeholder:text-slate-400 shadow-2xs transition focus:border-[#005E46] focus:outline-none focus:ring-2 focus:ring-[#005E46]/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FilterPill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "bg-[#005E46] text-white shadow-2xs"
          : "bg-white text-slate-600 border border-slate-200 hover:bg-[#EEF8FF]/60 hover:text-[#071B36]"
      }`}
    >
      <span>{children}</span>
      {typeof count === "number" && (
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
            active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "slate",
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "blue" | "emerald" | "amber" | "violet" | "slate";
  onClick?: () => void;
}) {
  const toneStyles: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 ring-blue-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
    slate: "bg-slate-100 text-slate-600 ring-slate-200/70",
  };
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={`w-full rounded-xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition ${
        onClick ? "hover:border-slate-300 hover:shadow-sm cursor-pointer" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ring-1 ${toneStyles[tone]}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {value}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500 truncate">{hint}</p>}
    </Tag>
  );
}

const BADGE_MAP: Record<string, { label: string; dot: string; bg: string }> = {
  published: {
    label: "Published",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  active: {
    label: "Active",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  draft: {
    label: "Draft",
    dot: "bg-slate-400",
    bg: "bg-slate-100 text-slate-600 ring-slate-200/70",
  },
  hidden: {
    label: "Hidden",
    dot: "bg-slate-400",
    bg: "bg-slate-100 text-slate-600 ring-slate-200/70",
  },
  new: { label: "New", dot: "bg-blue-500", bg: "bg-blue-50 text-blue-700 ring-blue-200/70" },
  in_progress: {
    label: "In Progress",
    dot: "bg-amber-500",
    bg: "bg-amber-50 text-amber-700 ring-amber-200/70",
  },
  won: {
    label: "Won",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  lost: { label: "Lost", dot: "bg-slate-400", bg: "bg-slate-100 text-slate-600 ring-slate-200/70" },
  submitted: {
    label: "Submitted",
    dot: "bg-blue-500",
    bg: "bg-blue-50 text-blue-700 ring-blue-200/70",
  },
  contacted: {
    label: "Contacted",
    dot: "bg-sky-500",
    bg: "bg-sky-50 text-sky-700 ring-sky-200/70",
  },
  proposal_sent: {
    label: "Proposal Sent",
    dot: "bg-violet-500",
    bg: "bg-violet-50 text-violet-700 ring-violet-200/70",
  },
  in_discussion: {
    label: "In Discussion",
    dot: "bg-amber-500",
    bg: "bg-amber-50 text-amber-700 ring-amber-200/70",
  },
  project_confirmed: {
    label: "Project Confirmed",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  reward_paid: {
    label: "Reward Paid",
    dot: "bg-teal-500",
    bg: "bg-teal-50 text-teal-700 ring-teal-200/70",
  },
  closed: {
    label: "Closed",
    dot: "bg-slate-400",
    bg: "bg-slate-100 text-slate-600 ring-slate-200/70",
  },
  follow_up_required: {
    label: "Follow-up Required",
    dot: "bg-amber-500",
    bg: "bg-amber-50 text-amber-700 ring-amber-200/70",
  },
  qualified: {
    label: "Qualified",
    dot: "bg-indigo-500",
    bg: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
  },
  converted: {
    label: "Converted",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  not_interested: {
    label: "Not Interested",
    dot: "bg-slate-400",
    bg: "bg-slate-100 text-slate-600 ring-slate-200/70",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-rose-500",
    bg: "bg-rose-50 text-rose-700 ring-rose-200/70",
  },
};

export function StatusBadge({ status, labelOverride }: { status: string; labelOverride?: string }) {
  const cfg = BADGE_MAP[status] ?? {
    label: labelOverride ?? status,
    dot: "bg-slate-400",
    bg: "bg-slate-100 text-slate-700 ring-slate-200/70",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cfg.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {labelOverride ?? cfg.label}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  children,
  onClose,
  size = "lg",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  size?: "md" | "lg" | "xl";
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const maxW = size === "xl" ? "max-w-3xl" : size === "md" ? "max-w-lg" : "max-w-2xl";

  return (
    <div
      className="admin-shell fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/45 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxW} bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200/80 shadow-2xl flex flex-col max-h-[94vh] sm:max-h-[90vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 flex items-center justify-center transition shrink-0"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title = "Delete item?",
  description = "This action cannot be undone.",
  confirmLabel = "Delete",
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="admin-shell fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-700 transition disabled:opacity-60"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FieldRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-slate-700">{label}</label>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

const inputBaseClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#071B36] placeholder:text-slate-400 shadow-2xs transition focus:border-[#005E46] focus:outline-none focus:ring-2 focus:ring-[#005E46]/15";

export function TextInput({
  value,
  onChange,
  type = "text",
  placeholder,
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className={inputBaseClass}
    />
  );
}

export function TextArea({
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className={inputBaseClass}
    />
  );
}

export function SelectInput({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputBaseClass}>
      {children}
    </select>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  size = "md",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const sizes = size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-sm";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#005E46] font-medium text-white shadow-2xs transition hover:bg-[#03563E] active:scale-[0.99] disabled:opacity-50 ${sizes} ${className}`}
    >
      {children}
    </button>
  );
}

export function SaveBtn({ saving, label = "Save changes" }: { saving: boolean; label?: string }) {
  return (
    <div className="pt-2 flex items-center justify-end border-t border-slate-100">
      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        {saving ? "Saving..." : label}
      </button>
    </div>
  );
}

export function IconBtn({
  onClick,
  title,
  variant = "default",
  children,
}: {
  onClick: () => void;
  title?: string;
  variant?: "default" | "danger";
  children: ReactNode;
}) {
  const style =
    variant === "danger"
      ? "text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900";
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white transition ${style}`}
    >
      {children}
    </button>
  );
}

export function CopyBtn({ text, title = "Copy shareable link" }: { text: string; title?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <IconBtn
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      title={title}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </IconBtn>
  );
}
