import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSignature,
  Film,
  Flag,
  Loader2,
  Lock,
  MessageSquare,
  RefreshCw,
  Rocket,
  Sparkles,
  Star,
  Unlock,
  UploadCloud,
  Video,
} from "lucide-react";
import {
  clientSubmitJourneyStage,
  clientUploadJourneyVideo,
  getClientJourneyStages,
} from "@/lib/journey.functions";
import {
  type JourneyStage,
  type JourneyStageKey,
  normalizeJourneyStages,
} from "@/lib/journey-meta";

const STAGE_ICONS: Record<JourneyStageKey, React.ComponentType<{ className?: string }>> = {
  project_completion: CheckCircle2,
  final_checkins: ClipboardCheck,
  feedback_video: Video,
  agreement_approval: FileSignature,
  project_launch: Rocket,
};

function readFileBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read selected video file"));
    reader.readAsDataURL(file);
  });
}

function formatDateTime(value?: string | null) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return value;
  }
}

export function PortalJourneyRoadmap({
  portalUid,
  initialStages,
  clientName,
}: {
  portalUid: string;
  initialStages: JourneyStage[];
  clientName?: string;
}) {
  const qc = useQueryClient();
  const fetchStages = useServerFn(getClientJourneyStages);
  const uploadVideoFn = useServerFn(clientUploadJourneyVideo);
  const submitStageFn = useServerFn(clientSubmitJourneyStage);

  const {
    data: liveStages,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["client-journey-roadmap", portalUid],
    queryFn: () => fetchStages({ data: { portalUid } }),
    initialData: normalizeJourneyStages(initialStages),
    refetchInterval: 15000,
  });

  const stages = normalizeJourneyStages(liveStages);
  const completedCount = stages.filter((s) => s.status === "completed").length;
  const unlockedCount = stages.filter((s) => !s.locked).length;
  const pct = Math.round((completedCount / stages.length) * 100);

  const feedbackStage = stages.find((s) => s.key === "feedback_video");
  const agreementStage = stages.find((s) => s.key === "agreement_approval");
  const remoteRating = feedbackStage?.feedback_rating;
  const remoteFeedbackText = feedbackStage?.feedback_text;
  const remoteVideoUrl = feedbackStage?.video_url;
  const remoteApprovedBy = agreementStage?.approved_by;

  const [rating, setRating] = useState<number>(remoteRating || 5);
  const [feedbackText, setFeedbackText] = useState<string>(remoteFeedbackText || "");
  const [videoUrl, setVideoUrl] = useState<string>(remoteVideoUrl || "");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [signerName, setSignerName] = useState<string>(remoteApprovedBy || clientName || "");
  const [agreedChecked, setAgreedChecked] = useState<boolean>(Boolean(agreementStage?.approved_at));

  useEffect(() => {
    if (remoteRating) setRating(remoteRating);
    if (remoteFeedbackText) {
      setFeedbackText((prev) => prev || remoteFeedbackText);
    }
    if (remoteVideoUrl) {
      setVideoUrl((prev) => prev || remoteVideoUrl);
    }
  }, [remoteRating, remoteFeedbackText, remoteVideoUrl]);

  useEffect(() => {
    if (remoteApprovedBy) {
      setSignerName(remoteApprovedBy);
      setAgreedChecked(true);
    }
  }, [remoteApprovedBy]);

  async function handleVideoFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast.error("Please choose a valid video file (MP4, WebM, MOV)");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Video exceeds 20 MB limit. Please compress it or paste a hosted link below.");
      return;
    }
    setUploadingVideo(true);
    try {
      const dataBase64 = await readFileBase64(file);
      const uploaded = await uploadVideoFn({
        data: {
          portalUid,
          filename: file.name,
          contentType: file.type || "video/mp4",
          dataBase64,
        },
      });
      setVideoUrl(uploaded.url);
      toast.success("Video uploaded! Click 'Submit Feedback & Video' to save this stage.");
    } catch (e) {
      toast.error((e as Error).message || "Video upload failed");
    } finally {
      setUploadingVideo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const submitFeedback = useMutation({
    mutationFn: () =>
      submitStageFn({
        data: {
          portalUid,
          stageKey: "feedback_video",
          payload: {
            feedback_rating: rating,
            feedback_text: feedbackText.trim(),
            video_url: videoUrl.trim(),
            video_submitted_at: new Date().toISOString(),
          },
        },
      }),
    onSuccess: (res) => {
      qc.setQueryData(["client-journey-roadmap", portalUid], res.stages);
      qc.invalidateQueries({ queryKey: ["client-journey-roadmap", portalUid] });
      toast.success("Feedback and project video submitted!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const submitAgreement = useMutation({
    mutationFn: () =>
      submitStageFn({
        data: {
          portalUid,
          stageKey: "agreement_approval",
          payload: {
            approved_by: signerName.trim(),
            approved_at: new Date().toISOString(),
          },
        },
      }),
    onSuccess: (res) => {
      qc.setQueryData(["client-journey-roadmap", portalUid], res.stages);
      qc.invalidateQueries({ queryKey: ["client-journey-roadmap", portalUid] });
      toast.success("Final agreement approved and signed off!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      {/* Header Progress Banner — bright, crisp, zero blur/glow */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs">
              <Flag className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
                  Project Journey Roadmap
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live Admin Controlled
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600">
                Track every milestone from completion and check-ins to video feedback, agreement
                sign-off, and official launch.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-blue-600 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh status
          </button>
        </div>

        {/* Summary metrics + progress bar */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-100 bg-[#F7FAFF] px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Overall Progress</div>
            <div className="mt-0.5 text-lg font-semibold text-blue-700 tabular-nums">{pct}%</div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-[#F7FAFF] px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Stages Completed</div>
            <div className="mt-0.5 text-lg font-semibold text-emerald-700 tabular-nums">
              {completedCount} of {stages.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-[#F7FAFF] px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">Unlocked Stages</div>
            <div className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums">
              {unlockedCount} of {stages.length}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Vertical 5-Stage Roadmap Timeline */}
      <div className="relative space-y-4">
        {stages.map((stage, idx) => {
          const Icon = STAGE_ICONS[stage.key];
          const isCompleted = stage.status === "completed";
          const isInProgress = stage.status === "in_progress";
          const isLocked = stage.locked;

          return (
            <div
              key={stage.key}
              className={`group relative rounded-2xl border p-5 transition-all duration-200 ${
                isLocked
                  ? "border-slate-200/90 bg-slate-50/90"
                  : isCompleted
                    ? "border-emerald-200 bg-white shadow-xs"
                    : "border-blue-200 bg-white shadow-xs hover:border-blue-300"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  {/* Stage Icon Node */}
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                      isLocked
                        ? "border-slate-200 bg-white text-slate-400"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                          : isInProgress
                            ? "border-orange-200 bg-orange-50 text-orange-600"
                            : "border-blue-200 bg-blue-50 text-blue-600"
                    }`}
                  >
                    {isLocked ? <Lock className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Stage {idx + 1}
                      </span>

                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                          <Lock className="h-3 w-3" /> Locked by Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 border border-blue-200/70">
                          <Unlock className="h-3 w-3" /> Unlocked
                        </span>
                      )}

                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </span>
                      )}
                      {!isCompleted && isInProgress && !isLocked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700 border border-orange-200">
                          <Clock className="h-3 w-3" /> Active Now
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-1 text-base font-semibold ${
                        isLocked ? "text-slate-600" : "text-slate-900"
                      }`}
                    >
                      {stage.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600">{stage.description}</p>
                  </div>
                </div>

                {stage.completed_at && (
                  <div className="shrink-0 text-left sm:text-right text-[11px] text-emerald-700 font-medium">
                    Completed {formatDateTime(stage.completed_at)}
                  </div>
                )}
              </div>

              {/* Admin Update Banner */}
              {stage.admin_note && (
                <div className="mt-3.5 rounded-xl border border-blue-100 bg-[#F7FAFF] px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">Team Update: </span>
                    {stage.admin_note}
                  </div>
                </div>
              )}

              {/* Locked Notice */}
              {isLocked && (
                <div className="mt-3.5 rounded-xl border border-dashed border-slate-200 bg-white/80 px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    This stage is currently locked and will unlock automatically once the team
                    enables it from the admin panel.
                  </span>
                </div>
              )}

              {/* Stage 3 Interactive Section: Feedback & Video Upload */}
              {stage.key === "feedback_video" && !isLocked && (
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Left: Star rating + Client feedback */}
                    <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F7FAFF] p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                          Your Project Feedback
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              aria-label={`Rate ${star} stars`}
                              className="p-0.5 transition-transform hover:scale-110"
                            >
                              <Star
                                className={`h-4 w-4 ${
                                  star <= rating
                                    ? "fill-amber-400 text-amber-500"
                                    : "text-slate-300"
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <textarea
                        rows={4}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder="Share your experience with the build, final output, or testimonial feedback..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>

                    {/* Right: Video Upload Option + Preview */}
                    <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#F7FAFF] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <Film className="h-3.5 w-3.5 text-orange-600" />
                          Project Video Upload
                        </span>
                        <span className="text-[11px] text-slate-500">
                          MP4 / WebM / MOV · Max 20 MB
                        </span>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => void handleVideoFile(e.target.files?.[0])}
                      />

                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOver(false);
                          void handleVideoFile(e.dataTransfer.files?.[0]);
                        }}
                        onClick={() => !uploadingVideo && fileInputRef.current?.click()}
                        className={`cursor-pointer rounded-xl border-2 border-dashed p-4 text-center transition ${
                          dragOver
                            ? "border-blue-500 bg-blue-50"
                            : "border-blue-200 bg-white hover:border-blue-400 hover:bg-blue-50/40"
                        }`}
                      >
                        {uploadingVideo ? (
                          <div className="flex flex-col items-center gap-1.5 py-1 text-blue-700">
                            <Loader2 className="h-6 w-6 animate-spin" />
                            <span className="text-xs font-medium">Uploading project video...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 py-1">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                              <UploadCloud className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-800">
                              Click to choose video or drag &amp; drop
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Upload your video review or walkthrough directly
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Or paste video link (optional)
                        </label>
                        <input
                          type="url"
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                        />
                      </div>

                      {videoUrl && (
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                          <video
                            src={videoUrl}
                            controls
                            className="max-h-52 w-full object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {stage.video_submitted_at
                        ? `Last submitted on ${formatDateTime(stage.video_submitted_at)}`
                        : "Submit your feedback and/or video to mark this stage complete."}
                    </span>
                    <button
                      type="button"
                      disabled={
                        submitFeedback.isPending ||
                        uploadingVideo ||
                        (!feedbackText.trim() && !videoUrl.trim())
                      }
                      onClick={() => submitFeedback.mutate()}
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50"
                    >
                      {submitFeedback.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      {submitFeedback.isPending ? "Submitting..." : "Submit Feedback & Video"}
                    </button>
                  </div>
                </div>
              )}

              {/* Stage 4 Interactive Section: Agreement & Final Approval */}
              {stage.key === "agreement_approval" && !isLocked && (
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-[#F7FAFF] p-4 text-xs text-slate-700 leading-relaxed">
                    <div className="font-semibold text-slate-900 mb-1">
                      Final Delivery Agreement Summary
                    </div>
                    {stage.agreement_text ||
                      "I confirm that all agreed project deliverables, final check-ins, and review items have been verified and are approved for final launch."}
                  </div>

                  {stage.approved_at ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        Approved and digitally signed by{" "}
                        <strong className="font-semibold">{stage.approved_by}</strong> on{" "}
                        {formatDateTime(stage.approved_at)}.
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div className="flex-1 space-y-2.5">
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={agreedChecked}
                            onChange={(e) => setAgreedChecked(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          I confirm final deliverables and approve moving to Project Launch.
                        </label>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Authorized Name (Digital Sign-off)
                          </label>
                          <input
                            type="text"
                            value={signerName}
                            onChange={(e) => setSignerName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full sm:max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={submitAgreement.isPending || !agreedChecked || !signerName.trim()}
                        onClick={() => submitAgreement.mutate()}
                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-50"
                      >
                        {submitAgreement.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileSignature className="h-4 w-4" />
                        )}
                        {submitAgreement.isPending ? "Signing off..." : "Approve & Sign Off"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Stage 5 Launch Celebration */}
              {stage.key === "project_launch" && !isLocked && isCompleted && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2.5">
                  <Rocket className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong className="font-semibold">Project Officially Launched!</strong> Thank
                    you for building with DevCreativeWorks.
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
