import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  Gift,
  Mail,
  MessageCircle,
  PhoneCall,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getClientPortalReferrals } from "@/lib/referral.functions";
import {
  computeReferralStats,
  REFERRAL_STATUS_LABEL,
  REFERRAL_STATUSES,
  type NormalizedReferral,
} from "@/lib/referral-meta";

const STATUS_BADGE_CLASS: Record<string, string> = {
  new: "bg-sky-50 text-sky-700 ring-sky-200/80",
  contacted: "bg-blue-50 text-blue-700 ring-blue-200/80",
  follow_up_required: "bg-amber-50 text-amber-800 ring-amber-200/80",
  qualified: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  proposal_sent: "bg-violet-50 text-violet-700 ring-violet-200/80",
  converted: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  not_interested: "bg-slate-100 text-slate-600 ring-slate-200/80",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200/80",
};

const PIPELINE_STEPS = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "follow_up_required", label: "Follow-up" },
  { key: "qualified", label: "Qualified" },
  { key: "proposal_sent", label: "Proposal" },
  { key: "converted", label: "Converted" },
] as const;

const STAGE_GUIDANCE: Record<string, string> = {
  new: "Enquiry received! Our team is reviewing the requirements and will reach out shortly.",
  contacted: "Our team has initiated contact with the business owner.",
  follow_up_required: "Initial conversation completed; a follow-up call or review is scheduled.",
  qualified: "Opportunity qualified! Our team is scoping the technical solution and timeline.",
  proposal_sent: "A tailored project proposal and quotation has been shared with the business.",
  converted: "Project confirmed and converted! Thank you for a successful referral.",
  not_interested: "The business opted not to proceed at this time.",
  rejected: "This referral enquiry could not be progressed.",
};

export function PortalReferrals({
  portalUid,
  fallbackCode,
  fallbackCreatedAt,
}: {
  portalUid: string;
  fallbackCode: string;
  fallbackCreatedAt: string;
}) {
  const fetchReferrals = useServerFn(getClientPortalReferrals);
  const { data, isLoading, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["client-portal-referrals", portalUid],
    queryFn: () => fetchReferrals({ data: { portalUid } }),
    refetchInterval: 15000,
  });

  const referralCode = data?.referralCode || fallbackCode;
  const createdAt = data?.referralCreatedAt || fallbackCreatedAt;
  const referrals: NormalizedReferral[] = data?.referrals ?? [];
  const stats = computeReferralStats(referrals);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://devcreativeworks.com";
  const referralLink = `${origin}/refer/${referralCode}`;

  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showQrModal, setShowQrModal] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (qrCanvasRef.current && referralLink) {
      QRCode.toCanvas(qrCanvasRef.current, referralLink, {
        width: 180,
        margin: 1,
        color: { dark: "#0f172a", light: "#ffffff" },
      }).catch(() => {});
    }
  }, [referralLink, showQrModal]);

  const whatsappText = `Hi! I would like to introduce you to Dev Creative Works. They provide professional business solutions. You can register your business enquiry using my referral link:\n\n${referralLink}\n\nFeel free to check it out!`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
  const emailSubject = encodeURIComponent("Introduction to Dev Creative Works");
  const emailBody = encodeURIComponent(whatsappText);
  const emailUrl = `mailto:?subject=${emailSubject}&body=${emailBody}`;

  const downloadQr = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(referralLink, {
        width: 600,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${referralCode}-referral-qr.png`;
      a.click();
      toast.success("Referral QR code downloaded");
    } catch {
      toast.error("Could not generate QR code");
    }
  };

  const filtered = referrals.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.business_name.toLowerCase().includes(q) ||
      r.contact_person.toLowerCase().includes(q) ||
      r.enquiry_id.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const kpis = [
    {
      label: "Total Referrals",
      value: stats.total,
      icon: Users,
      tone: "bg-gradient-to-br from-[#1565d8] to-[#3b82f6] text-white",
    },
    {
      label: "New Referrals",
      value: stats.newCount,
      icon: Sparkles,
      tone: "bg-gradient-to-br from-sky-500 to-cyan-500 text-white",
    },
    {
      label: "Contacted",
      value: stats.contacted,
      icon: PhoneCall,
      tone: "bg-gradient-to-br from-indigo-500 to-blue-500 text-white",
    },
    {
      label: "Qualified Leads",
      value: stats.qualified,
      icon: UserCheck,
      tone: "bg-gradient-to-br from-violet-500 to-purple-500 text-white",
    },
    {
      label: "Converted Customers",
      value: stats.converted,
      icon: Trophy,
      tone: "bg-gradient-to-br from-emerald-500 to-teal-500 text-white",
    },
    {
      label: "Pending Referrals",
      value: stats.pending,
      icon: Clock,
      tone: "bg-gradient-to-br from-[#f97316] to-amber-500 text-white",
    },
  ];

  const lastSyncTime = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

  return (
    <div className="space-y-6">
      {/* Unique Referral Link & Share Card */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-white p-5 sm:p-6 shadow-xs"
      >
        <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700 ring-1 ring-inset ring-teal-200">
                <Gift className="h-3.5 w-3.5" /> My Referrals
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Active since{" "}
                {new Date(createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900">
                Refer Businesses &amp; Track Live Progress
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Share your unique referral link with business owners. Every enquiry submitted via
                your link is automatically attributed to you.
              </p>
            </div>

            {/* Code + URL Bar */}
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-4 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Unique Code
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-blue-600">
                  {referralCode}
                </div>
              </div>
              <div className="sm:col-span-8 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Your Referral Link
                  </div>
                  <div className="mt-0.5 text-xs font-mono text-slate-700 truncate">
                    {referralLink}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(referralLink);
                    setCopied(true);
                    toast.success("Referral link copied");
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-blue-600 transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Share Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-medium text-white shadow-2xs hover:bg-emerald-700 transition"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Share on WhatsApp
              </a>
              <a
                href={emailUrl}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Mail className="h-3.5 w-3.5 text-blue-600" /> Share via Email
              </a>
              <button
                type="button"
                onClick={downloadQr}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" /> Download QR
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition sm:hidden"
              >
                <QrCode className="h-3.5 w-3.5 text-slate-500" /> View QR
              </button>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-4 justify-end">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 text-center shadow-2xs">
              <canvas ref={qrCanvasRef} className="block rounded-lg mx-auto" />
              <div className="mt-2 text-[11px] font-medium text-slate-500">
                Scan to open referral form
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              whileHover={{ y: -3 }}
              className="group rounded-2xl border border-blue-100/90 bg-white p-4 shadow-2xs transition hover:border-blue-200"
            >
              <div
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl shadow-xs transition-transform group-hover:scale-110 group-hover:rotate-6 ${item.tone}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="mt-2.5 text-2xl font-semibold text-slate-900 tabular-nums">
                {isLoading ? "—" : item.value}
              </div>
              <div className="text-[11px] font-medium text-slate-500">{item.label}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Live Referral Status Tracker */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                Referral Status Tracker
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
              {lastSyncTime && (
                <span className="text-[11px] text-slate-400 tabular-nums">
                  Synced {lastSyncTime}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live updates from our team as your referrals progress
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search business or enquiry ID..."
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              title="Refresh live status"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? "animate-spin text-blue-600" : ""}`}
              />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              statusFilter === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            All ({referrals.length})
          </button>
          {REFERRAL_STATUSES.map((s) => {
            const count = referrals.filter((r) => r.status === s).length;
            if (count === 0) return null;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  statusFilter === s
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {REFERRAL_STATUS_LABEL[s]} ({count})
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-10 px-4 text-center">
            <Gift className="h-7 w-7 text-slate-300 mx-auto" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              {referrals.length === 0 ? "No referrals submitted yet" : "No matching referrals"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Share your unique link above via WhatsApp or Email to refer a business.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <ReferralTrackerCard key={r.id} referral={r} />
            ))}
          </div>
        )}
      </section>

      {/* Mobile QR Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-sm font-semibold text-slate-900">Your Referral QR Code</h4>
            <p className="text-xs font-mono text-blue-600 mt-0.5">{referralCode}</p>
            <div className="mt-4 flex justify-center">
              <canvas ref={qrCanvasRef} className="block rounded-lg border border-slate-200 p-2" />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={downloadQr}
                className="flex-1 h-9 rounded-xl bg-slate-900 text-xs font-medium text-white"
              >
                Download PNG
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReferralTrackerCard({ referral }: { referral: NormalizedReferral }) {
  const [expanded, setExpanded] = useState(false);
  const isClosedNegative = referral.status === "not_interested" || referral.status === "rejected";
  const activeStepIdx = PIPELINE_STEPS.findIndex((s) => s.key === referral.status);
  const resolvedIdx = activeStepIdx >= 0 ? activeStepIdx : 0;

  return (
    <motion.div
      layout
      whileHover={{ y: -1 }}
      className="rounded-xl border border-slate-200/90 bg-white overflow-hidden transition hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left p-4 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-medium text-slate-600">
                {referral.enquiry_id}
              </span>
              <span className="text-sm font-semibold text-slate-900 truncate">
                {referral.business_name || referral.contact_person}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                  STATUS_BADGE_CLASS[referral.status] ??
                  "bg-slate-100 text-slate-700 ring-slate-200"
                }`}
              >
                {REFERRAL_STATUS_LABEL[referral.status] ?? referral.status}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>Contact: {referral.contact_person}</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar className="h-3 w-3 text-slate-400" />
                {new Date(referral.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              {referral.assigned_to && (
                <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                  <CheckCircle2 className="h-3 w-3 text-teal-600" /> {referral.assigned_to}
                </span>
              )}
            </div>
          </div>

          <ChevronDown
            className={`h-4 w-4 text-slate-400 shrink-0 transition-transform self-end sm:self-center ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </div>

        {/* Visual 6-Stage Pipeline Stepper */}
        {!isClosedNegative && (
          <div className="grid grid-cols-6 gap-1.5 pt-1">
            {PIPELINE_STEPS.map((st, idx) => {
              const done =
                idx < resolvedIdx || (idx === resolvedIdx && referral.status === "converted");
              const current = idx === resolvedIdx && referral.status !== "converted";
              return (
                <div key={st.key} className="space-y-1">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      done
                        ? "bg-emerald-500"
                        : current
                          ? "bg-blue-600 animate-pulse"
                          : "bg-slate-100"
                    }`}
                  />
                  <div
                    className={`text-[10px] font-medium truncate text-center ${
                      done
                        ? "text-emerald-700"
                        : current
                          ? "text-blue-700 font-semibold"
                          : "text-slate-400"
                    }`}
                  >
                    {st.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 space-y-2.5 text-xs">
              <p className="text-slate-600 leading-relaxed">
                <strong className="text-slate-800">Current Stage:</strong>{" "}
                {STAGE_GUIDANCE[referral.status] ?? "Our team is actively tracking this referral."}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Assigned Team Member:{" "}
                  <strong className="text-slate-800">
                    {referral.assigned_to || "Assigning specialist"}
                  </strong>
                </span>
                <span className="tabular-nums">
                  Last updated:{" "}
                  {new Date(referral.updated_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </div>

              {referral.interested_services.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {referral.interested_services.map((srv) => (
                    <span
                      key={srv}
                      className="rounded-md bg-white border border-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {srv}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
