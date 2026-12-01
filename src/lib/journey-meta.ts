export type JourneyStageKey =
  | "project_completion"
  | "final_checkins"
  | "feedback_video"
  | "agreement_approval"
  | "project_launch";

export type JourneyStageStatus = "pending" | "in_progress" | "completed";

export type JourneyStage = {
  key: JourneyStageKey;
  title: string;
  description: string;
  locked: boolean;
  status: JourneyStageStatus;
  admin_note?: string;
  updated_at?: string | null;
  completed_at?: string | null;
  // Stage 3: Feedback & Video Submission
  feedback_text?: string;
  feedback_rating?: number;
  video_url?: string;
  video_submitted_at?: string | null;
  // Stage 4: Agreement & Approval
  agreement_text?: string;
  approved_by?: string;
  approved_at?: string | null;
};

export const DEFAULT_JOURNEY_STAGES: JourneyStage[] = [
  {
    key: "project_completion",
    title: "Project Completion",
    description: "Complete all agreed project requirements.",
    locked: false,
    status: "in_progress",
  },
  {
    key: "final_checkins",
    title: "Final Check-ins",
    description: "Review the project and confirm final changes.",
    locked: true,
    status: "pending",
  },
  {
    key: "feedback_video",
    title: "Feedback & Video Submission",
    description: "Collect client feedback and submit the project video.",
    locked: true,
    status: "pending",
  },
  {
    key: "agreement_approval",
    title: "Agreement & Approval",
    description: "Complete the agreement and obtain final approval.",
    locked: true,
    status: "pending",
  },
  {
    key: "project_launch",
    title: "Project Launch Final Stage",
    description: "Officially launch and deliver the project.",
    locked: true,
    status: "pending",
  },
];

export function normalizeJourneyStages(input?: unknown): JourneyStage[] {
  const incoming = Array.isArray(input) ? (input as Partial<JourneyStage>[]) : [];
  return DEFAULT_JOURNEY_STAGES.map((def) => {
    const found = incoming.find((s) => s && s.key === def.key);
    if (!found) return { ...def };
    const status: JourneyStageStatus =
      found.status === "completed" || found.status === "in_progress" || found.status === "pending"
        ? found.status
        : def.status;
    return {
      ...def,
      ...found,
      key: def.key,
      title: found.title?.trim() || def.title,
      description: found.description?.trim() || def.description,
      locked: typeof found.locked === "boolean" ? found.locked : def.locked,
      status,
    };
  });
}
