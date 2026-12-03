import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  Film,
  Loader2,
  Lock,
  MessageSquare,
  Rocket,
  Save,
  Star,
  Trash2,
  Unlock,
  UploadCloud,
  Video,
} from "lucide-react";
import { adminUpsert, adminUploadFile } from "@/lib/admin.functions";
import {
  type JourneyStage,
  type JourneyStageKey,
  type JourneyStageStatus,
  normalizeJourneyStages,
} from "@/lib/journey-meta";
import { extractPortalData, packPortalNotes } from "@/lib/portal-meta";
import {
  FieldRow,
  PrimaryButton,
  SelectInput,
  TextArea,
  TextInput,
} from "@/components/admin/AdminUI";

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
    reader.onerror = () => reject(new Error("Failed to read video file"));
    reader.readAsDataURL(file);
  });
}

export function JourneyRoadmapManager({
  paymentRow,
  password,
  onClose,
}: {
  paymentRow: Record<string, unknown>;
  password: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const upsert = useServerFn(adminUpsert);
  const uploadFile = useServerFn(adminUploadFile);

  const extracted = extractPortalData(paymentRow);
  const [stages, setStages] = useState<JourneyStage[]>(() =>
    normalizeJourneyStages(extracted.journeyStages),
  );
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const unlockedCount = stages.filter((s) => !s.locked).length;
  const completedCount = stages.filter((s) => s.status === "completed").length;

  function patchStage(key: JourneyStageKey, patch: Partial<JourneyStage>) {
    const nowIso = new Date().toISOString();
    setStages((prev) =>
      prev.map((s) => {
        if (s.key !== key) return s;
        const nextStatus = patch.status ?? s.status;
        const nextCompletedAt =
          nextStatus === "completed"
            ? s.completed_at || nowIso
            : patch.status
              ? null
              : s.completed_at;
        return {
          ...s,
          ...patch,
          completed_at: nextCompletedAt,
          updated_at: nowIso,
        };
      }),
    );
  }

  function setAllLocks(locked: boolean) {
    const nowIso = new Date().toISOString();
    setStages((prev) => prev.map((s) => ({ ...s, locked, updated_at: nowIso })));
  }

  async function handleAdminVideoUpload(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast.error("Please select a valid video file (MP4, WebM, MOV)");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Video exceeds 20 MB upload limit. Compress it or paste a hosted video URL.");
      return;
    }
    setUploadingVideo(true);
    try {
      const dataBase64 = await readFileBase64(file);
      const res = await uploadFile({
        data: {
          password,
          filename: file.name,
          contentType: file.type || "video/mp4",
          dataBase64,
        },
      });
      patchStage("feedback_video", {
        video_url: res.url,
        video_submitted_at: new Date().toISOString(),
      });
      toast.success("Video uploaded and attached to Stage 3");
    } catch (e) {
      toast.error((e as Error).message || "Video upload failed");
    } finally {
      setUploadingVideo(false);
      if (videoInputRef.current) videoInputRef.current.value = "";
    }
  }

  const save = useMutation({
    mutationFn: async () => {
      const nextNotes = packPortalNotes(extracted.visibleNotes, {
        portal_uid: extracted.portalUid,
        invite_code: extracted.inviteCode,
        client_phones: extracted.clientPhones,
        referral_code: extracted.referralCode,
        referral_created_at: extracted.referralCreatedAt,
        referral_snapshots: extracted.referralSnapshots,
        journey_stages: stages,
        payment_proofs: extracted.paymentProofs,
        proofs_reset_at: extracted.proofsResetAt ?? undefined,
        welcome_new_mode: extracted.welcomeNewMode,
        upi_qr_url: extracted.upiQrUrl || undefined,
      });

      return upsert({
        data: {
          password,
          table: "payments",
          row: {
            id: paymentRow.id as string,
            journey_roadmap: stages,
            dashboard_notes: nextNotes,
          },
        },
      });
    },
    onSuccess: () => {
      toast.success("Journey roadmap updated");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      {/* Summary & quick lock controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-slate-500">Unlocked stages:</span>{" "}
            <span className="font-semibold text-slate-900 tabular-nums">
              {unlockedCount} / {stages.length}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Completed:</span>{" "}
            <span className="font-semibold text-emerald-700 tabular-nums">
              {completedCount} / {stages.length}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAllLocks(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition"
          >
            <Unlock className="h-3.5 w-3.5" /> Unlock all
          </button>
          <button
            type="button"
            onClick={() => setAllLocks(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            <Lock className="h-3.5 w-3.5" /> Lock all
          </button>
        </div>
      </div>

      {/* Stages list */}
      <div className="space-y-3">
        {stages.map((stage, index) => {
          const Icon = STAGE_ICONS[stage.key];
          const isCompleted = stage.status === "completed";
          const isInProgress = stage.status === "in_progress";

          return (
            <div
              key={stage.key}
              className={`rounded-xl border p-4 transition ${
                stage.locked
                  ? "border-slate-200 bg-slate-50/60"
                  : isCompleted
                    ? "border-emerald-200 bg-emerald-50/30"
                    : "border-blue-200 bg-white"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold ${
                      isCompleted
                        ? "border-emerald-200 bg-emerald-100 text-emerald-700"
                        : !stage.locked && isInProgress
                          ? "border-blue-200 bg-blue-100 text-blue-700"
                          : !stage.locked
                            ? "border-blue-200 bg-blue-50 text-blue-600"
                            : "border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Stage {index + 1}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          stage.locked
                            ? "bg-slate-200/80 text-slate-700"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {stage.locked ? (
                          <>
                            <Lock className="h-3 w-3" /> Locked
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3 w-3" /> Unlocked
                          </>
                        )}
                      </span>
                    </div>
                    <h4 className="mt-0.5 text-sm font-semibold text-slate-900">{stage.title}</h4>
                    <p className="text-xs text-slate-500">{stage.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => patchStage(stage.key, { locked: !stage.locked })}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium border transition ${
                      stage.locked
                        ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {stage.locked ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" /> Unlock stage
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Lock stage
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Status & Admin Note */}
              <div className="mt-3 pt-3 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FieldRow label="Stage status">
                  <SelectInput
                    value={stage.status}
                    onChange={(v) => patchStage(stage.key, { status: v as JourneyStageStatus })}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </SelectInput>
                </FieldRow>

                <div className="sm:col-span-2">
                  <FieldRow label="Admin update / client note">
                    <TextInput
                      value={stage.admin_note ?? ""}
                      onChange={(v) => patchStage(stage.key, { admin_note: v })}
                      placeholder="Optional update visible to the client on this stage..."
                    />
                  </FieldRow>
                </div>
              </div>

              {/* Stage 3: Video upload + Feedback preview */}
              {stage.key === "feedback_video" && (
                <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <Film className="h-3.5 w-3.5 text-blue-600" /> Project Video &amp; Feedback
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => void handleAdminVideoUpload(e.target.files?.[0])}
                      />
                      <button
                        type="button"
                        disabled={uploadingVideo}
                        onClick={() => videoInputRef.current?.click()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-medium text-blue-700 hover:bg-blue-100 transition disabled:opacity-60"
                      >
                        {uploadingVideo ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="h-3.5 w-3.5" />
                        )}
                        {uploadingVideo ? "Uploading video..." : "Upload video"}
                      </button>
                      {stage.video_url && (
                        <button
                          type="button"
                          onClick={() =>
                            patchStage("feedback_video", {
                              video_url: "",
                              video_submitted_at: null,
                            })
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <FieldRow label="Video URL" hint="Direct MP4/WebM link or uploaded video path">
                    <TextInput
                      value={stage.video_url ?? ""}
                      onChange={(v) => patchStage("feedback_video", { video_url: v })}
                      placeholder="https://... or upload video file above"
                    />
                  </FieldRow>

                  {stage.video_url && (
                    <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                      <video
                        src={stage.video_url}
                        controls
                        className="max-h-56 w-full object-contain"
                      />
                    </div>
                  )}

                  {(stage.feedback_text || stage.feedback_rating) && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-900">
                          <MessageSquare className="h-3.5 w-3.5" /> Client Feedback Received
                        </span>
                        {stage.feedback_rating ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {stage.feedback_rating} / 5
                          </span>
                        ) : null}
                      </div>
                      {stage.feedback_text && (
                        <p className="text-slate-700 whitespace-pre-wrap">{stage.feedback_text}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Stage 4: Agreement & Sign-off */}
              {stage.key === "agreement_approval" && (
                <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-3">
                  <FieldRow label="Agreement summary shown to client">
                    <TextArea
                      rows={2}
                      value={stage.agreement_text ?? ""}
                      onChange={(v) => patchStage("agreement_approval", { agreement_text: v })}
                      placeholder="Final project deliverables verified and approved for launch sign-off."
                    />
                  </FieldRow>
                  {stage.approved_by && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
                      Signed &amp; approved by{" "}
                      <span className="font-semibold">{stage.approved_by}</span>
                      {stage.approved_at
                        ? ` on ${new Date(stage.approved_at).toLocaleString("en-IN")}`
                        : ""}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer save bar */}
      <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={save.isPending}
          className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
        >
          Cancel
        </button>
        <PrimaryButton onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {save.isPending ? "Saving roadmap..." : "Save Journey Roadmap"}
        </PrimaryButton>
      </div>
    </div>
  );
}
