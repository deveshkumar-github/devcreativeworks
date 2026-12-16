import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Link2,
  MessageCircle,
  QrCode,
  RefreshCw,
  Sparkles,
  Wallet,
} from "lucide-react";
import { getClientPortalReferrals, requestReferralPortalAccess } from "@/lib/referral.functions";
import { getClientWalletData } from "@/lib/withdrawal.functions";
import { RedeemWithdrawalModal } from "@/components/portal/RedeemWithdrawalModal";
import { RewardsComingSoon } from "@/components/refer/RewardsComingSoon";
import {
  buildReferralLink,
  type NormalizedReferral,
  type ReferralProgressionStage,
} from "@/lib/referral-meta";

function getStageSummary(stages: ReferralProgressionStage[]) {
  const completed = stages.filter((s) => s.completed);
  const lastDone = completed[completed.length - 1];
  const nextPendingIdx = stages.findIndex((s) => !s.completed);
  return {
    doneCount: completed.length,
    stageTitle: lastDone?.label ?? stages[0]?.label ?? "Form Submitted",
    nextPendingIdx,
  };
}

function statusPill(status: string): { label: string; cls: string } {
  const s = status.toLowerCase();
  if (s === "converted" || s === "rewarded" || s === "completed" || s === "paid") {
    return { label: "Converted", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" };
  }
  if (s === "rejected" || s === "closed" || s === "cancelled") {
    return { label: "Referral Closed", cls: "bg-rose-50 text-rose-600 border border-rose-200" };
  }
  return { label: "Active Track", cls: "bg-emerald-50 text-[#005E46] border border-[#005E46]/20" };
}

function formatDateDMY(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatTime12h(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function PortalReferrals({
  portalUid,
  fallbackCode,
  section = "all",
}: {
  portalUid: string;
  fallbackCode: string;
  fallbackCreatedAt: string;
  section?: "all" | "referrals" | "earnings";
}) {
  const qc = useQueryClient();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const fetchReferrals = useServerFn(getClientPortalReferrals);
  const fetchWallet = useServerFn(getClientWalletData);
  const requestAccessFn = useServerFn(requestReferralPortalAccess);

  const requestAccessMutation = useMutation({
    mutationFn: () => requestAccessFn({ data: { portalUid } }),
    onSuccess: (res) => {
      if (res.ok) {
        toast.success("Referral portal access requested");
        qc.invalidateQueries({ queryKey: ["portal-referrals", portalUid] });
      } else {
        toast.error(res.error || "Failed to request access");
      }
    },
    onError: (err: Error) => toast.error(err.message || "Failed to request access"),
  });
  const [copiedKey, setCopiedKey] = useState<"link" | "code" | null>(null);
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});
  const [redeemOpen, setRedeemOpen] = useState(false);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["portal-referrals", portalUid],
    queryFn: () => fetchReferrals({ data: { portalUid } }),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const { data: walletData, refetch: refetchWallet } = useQuery({
    queryKey: ["portal-wallet", portalUid],
    queryFn: () => fetchWallet({ data: { portalUid } }),
    staleTime: 0,
    refetchOnWindowFocus: true,
    enabled: Boolean(data?.referralPortalUnlocked),
  });

  const referralCode = data?.referralCode || fallbackCode;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://devcreativeworks.com";
  const referralLink = buildReferralLink(origin, referralCode);

  useEffect(() => {
    if (!data?.referralPortalUnlocked || section === "earnings") return;
    let cancelled = false;
    QRCode.toDataURL(referralLink, { width: 200, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [data?.referralPortalUnlocked, referralLink, section]);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
        Loading referral portal...
      </div>
    );
  }

  if (!data?.referralPortalUnlocked) {
    return (
      <RewardsComingSoon
        variant="portal"
        onRequestAccess={() => requestAccessMutation.mutate()}
        accessRequested={Boolean(data?.referralAccessRequested)}
        isRequestingAccess={requestAccessMutation.isPending}
      />
    );
  }

  const referrals: NormalizedReferral[] = data?.referrals ?? [];

  const convertedCount = referrals.filter(
    (r) =>
      r.progression_stages.every((s) => s.completed) ||
      ["converted", "rewarded", "completed", "paid"].includes(r.status.toLowerCase()),
  ).length;
  const activeCount = referrals.filter(
    (r) => !["rejected", "closed", "cancelled"].includes(r.status.toLowerCase()),
  ).length;

  async function copyText(text: string, key: "link" | "code") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(key === "link" ? "Referral link copied!" : "Referral code copied!");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Hey! I'm working with Dev Creative Works for my digital brand & website. Submit your details using my referral link so their team can help you too: ${referralLink}`,
  )}`;

  function isExpanded(id: string, idx: number): boolean {
    if (id in collapsedMap) return !collapsedMap[id];
    return idx === 0;
  }

  function toggleRow(id: string, currentlyExpanded: boolean) {
    setCollapsedMap((prev) => ({ ...prev, [id]: currentlyExpanded }));
  }

  return (
    <div className="space-y-5">
      {section !== "earnings" && (
        <>
          {/* Hero Referral Link Card */}
          <div className="rounded-2xl border border-[#005E46]/15 bg-[linear-gradient(135deg,#022c22_0%,#005E46_60%,#03563E_100%)] p-5 sm:p-6 text-white shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#CBD810]">
                  <Gift className="h-3 w-3" /> Partner Referral Program
                </span>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Share your unique referral link
                </h2>
                <p className="text-xs sm:text-sm text-white/80 max-w-xl">
                  Anyone who submits their details through your link is automatically attributed to
                  your portal and tracked across every stage below.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-black/20 px-4 py-2.5 text-left sm:text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-[#8ADFF0]">
                  Your Referral Code
                </div>
                <div className="mt-0.5 flex items-center sm:justify-end gap-2">
                  <span className="font-mono text-lg font-bold tracking-wider text-[#CBD810]">
                    {referralCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(referralCode, "code")}
                    className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition"
                    title="Copy referral code"
                  >
                    {copiedKey === "code" ? (
                      <Check className="h-3.5 w-3.5 text-[#CBD810]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Link Box & Share Actions */}
            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex-1 flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm px-3.5 py-2.5 min-w-0">
                <Link2 className="h-4 w-4 text-[#8ADFF0] shrink-0" />
                <span className="font-mono text-xs sm:text-sm text-white truncate">
                  {referralLink}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText(referralLink, "link")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#CBD810] px-4 py-2.5 text-xs font-bold text-[#071B36] hover:bg-[#d8e522] transition"
                >
                  {copiedKey === "link" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedKey === "link" ? "Copied!" : "Copy Link"}
                </button>
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#8ADFF0]" />
                  Share
                </a>
                <a
                  href={referralLink}
                  target="_blank"
                  rel="noreferrer"
                  title="Open referral form"
                  className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 p-2.5 text-white hover:bg-white/20 transition"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Referral QR Code */}
          {qrDataUrl && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-2xs shrink-0">
                  <img
                    src={qrDataUrl}
                    alt={`Referral QR for ${referralCode}`}
                    className="h-28 w-28 object-contain"
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005E46]">
                    <QrCode className="h-3.5 w-3.5" />
                    Referral QR Code
                  </div>
                  <h4 className="mt-1 text-base font-bold text-[#071B36]">
                    Scan to Refer · {referralCode}
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-500 max-w-md">
                    Let clients scan this QR code to open your unique referral form directly.
                  </p>
                </div>
              </div>
              <a
                href={qrDataUrl}
                download={`referral-qr-${referralCode}.png`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 transition shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download QR
              </a>
            </div>
          )}

          {/* Tracking Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="text-[11px] font-medium text-slate-500">Total Submitted</div>
              <div className="mt-1 text-2xl font-bold text-[#071B36] tabular-nums">
                {referrals.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="text-[11px] font-medium text-slate-500">Active in Track</div>
              <div className="mt-1 text-2xl font-bold text-[#005E46] tabular-nums">
                {activeCount}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="text-[11px] font-medium text-slate-500">Converted</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600 tabular-nums">
                {convertedCount}
              </div>
            </div>
          </div>

          {/* Live Referral Progression Trackers */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#071B36] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#005E46]" />
                  Referral Progression Tracker
                </h3>
                <p className="text-xs text-slate-500">
                  Click any referral to inspect its stage-by-stage completion timeline
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {isLoading ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
                Loading tracked referrals...
              </div>
            ) : referrals.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center space-y-2">
                <div className="mx-auto h-10 w-10 rounded-xl bg-[#EEF8FF] text-[#005E46] flex items-center justify-center">
                  <Gift className="h-5 w-5" />
                </div>
                <div className="text-sm font-semibold text-[#071B36]">No referrals tracked yet</div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Share your unique link above. As soon as someone submits their details, their
                  progression stages will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {referrals.map((ref, idx) => {
                  const expanded = isExpanded(ref.id, idx);
                  const stages = ref.progression_stages;
                  const { stageTitle, nextPendingIdx } = getStageSummary(stages);
                  const pill = statusPill(ref.status);
                  const entryDate = formatDateDMY(ref.created_at);

                  return (
                    <div
                      key={ref.id}
                      className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden"
                    >
                      {/* Top Summary Bar */}
                      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <span className="text-sm sm:text-base font-semibold text-slate-800">
                            {ref.contact_person || "Referral Lead"}
                          </span>
                          <span className="rounded-md bg-[#005E46] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                            {ref.business_name && ref.business_name !== ref.contact_person
                              ? ref.business_name
                              : "DCW"}
                          </span>
                        </div>

                        {/* Stage Label + Mini Progress Dots */}
                        <div className="flex flex-col items-start sm:items-center gap-1.5">
                          <span className="text-xs font-medium text-slate-700">{stageTitle}</span>
                          <div className="flex items-center gap-1.5">
                            {stages.map((st, sIdx) => {
                              const isCurrent = sIdx === nextPendingIdx;
                              return (
                                <span
                                  key={st.step}
                                  className={`h-2 w-2 rounded-full ${
                                    st.completed
                                      ? "bg-emerald-500"
                                      : isCurrent
                                        ? "bg-blue-600"
                                        : "bg-slate-200"
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>

                        {/* Status Pill + Expand/Collapse */}
                        <div className="flex items-center gap-3 sm:gap-4 ml-auto">
                          <span
                            className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-medium ${pill.cls}`}
                          >
                            {pill.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleRow(ref.id, expanded)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
                          >
                            <span>{expanded ? "See Less" : "See Details"}</span>
                            {expanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Expanded Metadata Strip + Progression Stages Table */}
                      {expanded && (
                        <div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-slate-100 bg-slate-50/90 px-4 sm:px-6 py-3.5 text-center sm:text-left">
                            <div>
                              <div className="text-[11px] font-medium text-slate-500">
                                Phone Number
                              </div>
                              <div className="mt-0.5 text-xs sm:text-sm font-medium text-slate-800 tabular-nums">
                                {ref.mobile_number || "-"}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-medium text-slate-500">Email</div>
                              <div className="mt-0.5 text-xs sm:text-sm font-medium text-slate-800 truncate">
                                {ref.email || "-"}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-medium text-slate-500">
                                Need / Scope
                              </div>
                              <div className="mt-0.5 text-xs sm:text-sm font-medium text-slate-800 truncate">
                                {ref.requirements || "-"}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-medium text-slate-500">
                                Entry Date
                              </div>
                              <div className="mt-0.5 text-xs sm:text-sm font-medium text-slate-800 tabular-nums">
                                {entryDate}
                              </div>
                            </div>
                          </div>

                          <div className="px-4 sm:px-6 py-5">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-800 mb-3">
                              Progression Stages
                            </h4>

                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[600px] border-collapse text-left">
                                <thead>
                                  <tr className="text-xs font-semibold text-slate-600">
                                    <th className="pb-2.5 pl-4">Stage</th>
                                    <th className="pb-2.5 text-center">Completion Date</th>
                                    <th className="pb-2.5 text-center">Completion Time</th>
                                    <th className="pb-2.5 pr-4 text-center">Reward Amount</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200/80 text-xs sm:text-sm">
                                  {stages.map((stage, sIdx) => {
                                    const isDone = stage.completed;
                                    const isNext = sIdx === nextPendingIdx;
                                    const stageDate = isDone
                                      ? formatDateDMY(stage.completed_at || ref.created_at)
                                      : "-";
                                    const stageTime = isDone
                                      ? formatTime12h(stage.completed_at || ref.created_at)
                                      : "-";
                                    return (
                                      <tr
                                        key={stage.step}
                                        className={
                                          isNext
                                            ? "bg-[#eef2ff]/80"
                                            : "bg-white hover:bg-slate-50/50"
                                        }
                                      >
                                        <td className="py-3 pl-3 pr-4">
                                          <div className="flex items-center gap-3">
                                            <span
                                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                                isDone
                                                  ? "bg-emerald-600 text-white"
                                                  : isNext
                                                    ? "bg-blue-600 text-white"
                                                    : "bg-indigo-100 text-indigo-400"
                                              }`}
                                            >
                                              {stage.step}
                                            </span>
                                            <span
                                              className={`font-medium ${
                                                isDone || isNext
                                                  ? "text-slate-800"
                                                  : "text-slate-500"
                                              }`}
                                            >
                                              {stage.label}
                                            </span>
                                            {isDone && (
                                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-3 text-center text-slate-600 tabular-nums">
                                          {stageDate}
                                        </td>
                                        <td className="py-3 text-center text-slate-600 tabular-nums">
                                          {stageTime}
                                        </td>
                                        <td className="py-3 pr-4 text-center">
                                          {(() => {
                                            const rawLabel = stage.reward_label?.trim() ?? "";
                                            const displayReward = rawLabel
                                              ? /^\d+$/.test(rawLabel)
                                                ? `₹${Number(rawLabel).toLocaleString("en-IN")}`
                                                : rawLabel
                                              : stage.step === 6 && ref.reward_amount > 0
                                                ? `₹${ref.reward_amount.toLocaleString("en-IN")}`
                                                : "";

                                            if (displayReward) {
                                              return (
                                                <span className="inline-flex items-center justify-center rounded-full bg-indigo-500 px-3.5 py-1 text-[11px] font-semibold text-white shadow-2xs">
                                                  {displayReward}
                                                </span>
                                              );
                                            }
                                            if (stage.step >= 5) {
                                              return (
                                                <span className="inline-flex items-center justify-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-500">
                                                  Coming Soon
                                                </span>
                                              );
                                            }
                                            return <span className="text-slate-400">-</span>;
                                          })()}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* My Earnings, Referral Wallet & Withdrawal History */}
      {section !== "referrals" &&
        (() => {
          const earnings = data?.earnings ?? { redeemable_amount: 0, statements: [] };
          const withdrawals = walletData?.withdrawals ?? [];
          const wallet = walletData?.wallet ?? {
            totalReferralEarnings: Number(earnings.redeemable_amount) || 0,
            availableBalance: Number(earnings.redeemable_amount) || 0,
            pendingWithdrawal: 0,
            totalWithdrawn: 0,
            hasActiveRequest: false,
            minimumWithdrawal: 100,
          };
          const totalEarned = wallet.totalReferralEarnings;
          const redeemable = wallet.availableBalance;
          const canRedeem = redeemable >= wallet.minimumWithdrawal && !wallet.hasActiveRequest;
          const latestNotification = withdrawals.find(
            (w) => w.user_notification,
          )?.user_notification;

          function formatStatementDate(dateStr: string) {
            if (!dateStr) return "-";
            const d = new Date(dateStr);
            if (Number.isNaN(d.getTime())) return dateStr;
            const day = d.getDate();
            const mod100 = day % 100;
            const suffix =
              mod100 >= 11 && mod100 <= 13
                ? "th"
                : day % 10 === 1
                  ? "st"
                  : day % 10 === 2
                    ? "nd"
                    : day % 10 === 3
                      ? "rd"
                      : "th";
            const month = d.toLocaleString("en-US", { month: "long" });
            return `${month} ${day}${suffix}, ${d.getFullYear()}`;
          }

          return (
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#071B36] flex items-center gap-2">
                  <Wallet className="h-4.5 w-4.5 text-[#005E46]" />
                  My Earnings &amp; Referral Wallet
                </h3>
              </div>

              {latestNotification && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-900">
                  <Bell className="h-4 w-4 text-[#005E46] shrink-0" />
                  <span>{latestNotification}</span>
                </div>
              )}

              {/* Celebratory Earnings Banner */}
              <div className="rounded-xl border border-slate-200/90 bg-white px-4 sm:px-6 py-3.5 text-center shadow-2xs">
                {totalEarned > 0 ? (
                  <p className="text-xs sm:text-sm font-semibold text-blue-700">
                    <span aria-hidden="true" className="mr-1.5">
                      🎉
                    </span>
                    AMAZING! You&apos;ve earned{" "}
                    <span className="font-extrabold text-fuchsia-600">
                      ₹{totalEarned.toLocaleString("en-IN")}
                    </span>{" "}
                    so far — keep referring and keep earning more!
                    <span aria-hidden="true" className="ml-1.5">
                      🎊
                    </span>
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm font-medium text-slate-600">
                    <span aria-hidden="true" className="mr-1.5">
                      ✨
                    </span>
                    Share your referral link above to start earning rewards — your total earnings
                    will appear here!
                  </p>
                )}
              </div>

              {/* 4-Card Wallet Overview */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="text-[11px] font-medium text-slate-500">
                    Total Referral Earnings
                  </div>
                  <div className="mt-1 text-xl font-bold text-[#071B36] tabular-nums">
                    ₹{wallet.totalReferralEarnings.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/40 p-4 shadow-2xs">
                  <div className="text-[11px] font-semibold text-[#005E46]">Available Balance</div>
                  <div className="mt-1 text-xl font-bold text-[#005E46] tabular-nums">
                    ₹{wallet.availableBalance.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="text-[11px] font-medium text-slate-500">Pending Withdrawal</div>
                  <div className="mt-1 text-xl font-bold text-amber-600 tabular-nums">
                    ₹{wallet.pendingWithdrawal.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="text-[11px] font-medium text-slate-500">Total Withdrawn</div>
                  <div className="mt-1 text-xl font-bold text-slate-800 tabular-nums">
                    ₹{wallet.totalWithdrawn.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Total Redeemable Amount Card */}
              <div className="rounded-xl border border-slate-200/90 bg-white px-5 py-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-base sm:text-lg font-semibold text-[#071B36]">
                    Total Redeemable Amount
                  </div>
                  <p className="text-xs text-slate-500">
                    {wallet.hasActiveRequest
                      ? "You have an active withdrawal request currently being processed."
                      : "Minimum withdrawal ₹100 · Rewards are redeemable once confirmed."}
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-2xl sm:text-3xl font-bold text-[#071B36] tabular-nums">
                    <span>₹{redeemable.toLocaleString("en-IN")}</span>
                    <svg
                      viewBox="0 0 36 36"
                      className="h-7 w-7 shrink-0 drop-shadow-[0_2px_4px_rgba(180,83,9,0.35)]"
                      aria-hidden="true"
                    >
                      <defs>
                        <radialGradient id="dcwCoinFace" cx="35%" cy="30%" r="70%">
                          <stop offset="0%" stopColor="#FEF08A" />
                          <stop offset="45%" stopColor="#FACC15" />
                          <stop offset="85%" stopColor="#D97706" />
                          <stop offset="100%" stopColor="#B45309" />
                        </radialGradient>
                        <linearGradient id="dcwCoinRim" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#FDE047" />
                          <stop offset="50%" stopColor="#CA8A04" />
                          <stop offset="100%" stopColor="#92400E" />
                        </linearGradient>
                      </defs>
                      <circle cx="18" cy="18" r="17" fill="url(#dcwCoinRim)" />
                      <circle cx="18" cy="18" r="14.5" fill="url(#dcwCoinFace)" />
                      <circle
                        cx="18"
                        cy="18"
                        r="12"
                        fill="none"
                        stroke="#FEF9C3"
                        strokeOpacity="0.65"
                        strokeWidth="1"
                      />
                      <text
                        x="18"
                        y="23.5"
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="800"
                        fill="#78350F"
                      >
                        ₹
                      </text>
                      <text
                        x="17.6"
                        y="23"
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="800"
                        fill="#FEF9C3"
                        fillOpacity="0.7"
                      >
                        ₹
                      </text>
                    </svg>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canRedeem}
                  onClick={() => setRedeemOpen(true)}
                  className={`inline-flex h-10 items-center justify-center rounded-lg px-6 text-xs font-semibold transition shrink-0 ${
                    canRedeem
                      ? "bg-[#005E46] text-white hover:bg-[#03563E] shadow-xs"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  Redeem Now
                </button>
              </div>

              {/* Withdrawal History Table */}
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-[#071B36]">Withdrawal History</h4>
                <div className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left">
                      <thead>
                        <tr className="bg-slate-50/90 border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                          <th className="py-3 px-4">Request ID</th>
                          <th className="py-3 px-4">Amount</th>
                          <th className="py-3 px-4">Payment Method</th>
                          <th className="py-3 px-4">Request Date</th>
                          <th className="py-3 px-4">Payment Status</th>
                          <th className="py-3 px-4">Reference / Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                        {withdrawals.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-7 text-center text-xs text-slate-400">
                              No withdrawal requests submitted yet.
                            </td>
                          </tr>
                        ) : (
                          withdrawals.map((w) => {
                            const wCls =
                              w.status === "PAID"
                                ? "bg-emerald-100/80 text-emerald-700"
                                : w.status === "REJECTED"
                                  ? "bg-rose-100 text-rose-700"
                                  : w.status === "PROCESSING" || w.status === "APPROVED"
                                    ? "bg-sky-100 text-sky-700"
                                    : "bg-amber-100 text-amber-700";
                            return (
                              <tr key={w.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3 px-4 font-mono font-semibold text-[#071B36]">
                                  {w.request_id}
                                </td>
                                <td className="py-3 px-4 font-bold tabular-nums text-[#071B36]">
                                  ₹{Number(w.amount).toLocaleString("en-IN")}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-medium text-slate-800">
                                    {w.payment_method === "UPI" ? "UPI" : "Bank Transfer"}
                                  </div>
                                  <div className="font-mono text-[11px] text-slate-400">
                                    {w.masked_destination}
                                  </div>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap text-slate-500">
                                  {formatStatementDate(w.requested_at)}
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${wCls}`}
                                  >
                                    {w.status}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-xs">
                                  {w.status === "PAID" && w.utr_number ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono text-emerald-700 font-medium">
                                        UTR: {w.utr_number}
                                      </span>
                                      {w.payment_screenshot_url && (
                                        <a
                                          href={w.payment_screenshot_url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#005E46] hover:underline"
                                        >
                                          Screenshot <ExternalLink className="h-3 w-3" />
                                        </a>
                                      )}
                                    </div>
                                  ) : w.status === "REJECTED" && w.rejection_reason ? (
                                    <span className="text-rose-600">{w.rejection_reason}</span>
                                  ) : (
                                    <span className="text-slate-400">In progress</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <RedeemWithdrawalModal
                open={redeemOpen}
                portalUid={portalUid}
                availableBalance={redeemable}
                registeredMobile={walletData?.registeredMobile ?? ""}
                defaultName={walletData?.clientName ?? data?.clientName ?? ""}
                onClose={() => setRedeemOpen(false)}
                onSuccess={() => {
                  refetchWallet();
                  refetch();
                  qc.invalidateQueries({ queryKey: ["portal-wallet", portalUid] });
                }}
              />
            </div>
          );
        })()}
    </div>
  );
}
