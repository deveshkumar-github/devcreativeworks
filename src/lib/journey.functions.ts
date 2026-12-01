import { createServerFn } from "@tanstack/react-start";
import { extractPortalData } from "@/lib/portal-meta";
import type { JourneyStage } from "@/lib/journey-meta";

export const getClientJourneyStages = createServerFn({ method: "GET" })
  .inputValidator((d: { portalUid: string }) => d)
  .handler(async ({ data }): Promise<JourneyStage[]> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const { data: rows, error } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (error) throw new Error(error.message);

    const match = (rows ?? []).find((r) => {
      const meta = extractPortalData(r as unknown as Record<string, unknown>);
      return (
        meta.portalUid === data.portalUid || r.id === data.portalUid || r.slug === data.portalUid
      );
    });
    if (!match) throw new Error("Client portal not found.");
    return extractPortalData(match as unknown as Record<string, unknown>).journeyStages;
  });

export const clientUploadJourneyVideo = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { portalUid: string; filename: string; contentType: string; dataBase64: string }) => d,
  )
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    const ext =
      (data.filename.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
    const path = `uploads/video-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: te } = await supabase.rpc(
      "client_create_video_upload" as never,
      {
        p_portal_uid: data.portalUid,
        p_path: path,
      } as never,
    );

    if (te) {
      if (te.message.includes("Could not find the function")) {
        throw new Error(
          "Direct client video upload requires running migration 20261130150000_journey_roadmap.sql in Supabase. You can paste a video link (Google Drive / Loom / YouTube) below in the meantime.",
        );
      }
      throw new Error(te.message);
    }

    const binary = Uint8Array.from(atob(data.dataBase64), (c) => c.charCodeAt(0));
    const { error } = await supabase.storage.from("media").upload(path, binary, {
      contentType: data.contentType || "video/mp4",
      upsert: false,
    });
    if (error) throw new Error(error.message);

    const { data: pub } = supabase.storage.from("media").getPublicUrl(path);
    return { url: pub.publicUrl, path };
  });

export const clientSubmitJourneyStage = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      portalUid: string;
      stageKey: "feedback_video" | "agreement_approval";
      payload: {
        feedback_text?: string;
        feedback_rating?: number;
        video_url?: string;
        video_submitted_at?: string;
        approved_by?: string;
        approved_at?: string;
      };
    }) => d,
  )
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    // Verify stage is unlocked on the server
    const { data: rows, error: pe } = await supabase
      .from("payments")
      .select("*")
      .eq("status", "active");
    if (pe) throw new Error(pe.message);

    const match = (rows ?? []).find((r) => {
      const meta = extractPortalData(r as unknown as Record<string, unknown>);
      return (
        meta.portalUid === data.portalUid || r.id === data.portalUid || r.slug === data.portalUid
      );
    });
    if (!match) throw new Error("Client portal not found.");

    const meta = extractPortalData(match as unknown as Record<string, unknown>);
    const targetStage = meta.journeyStages.find((s) => s.key === data.stageKey);
    if (!targetStage || targetStage.locked) {
      throw new Error("This stage is currently locked by the admin.");
    }

    const { data: updatedStages, error: rpcErr } = await supabase.rpc(
      "client_submit_journey_stage" as never,
      {
        p_portal_uid: meta.portalUid,
        p_stage_key: data.stageKey,
        p_payload: data.payload,
      } as never,
    );

    if (!rpcErr && Array.isArray(updatedStages)) {
      return {
        ok: true,
        stages: updatedStages as JourneyStage[],
        savedViaFallback: false,
      };
    }

    // Fallback: record submission into contacts so admin receives it even before SQL migration is run
    const details =
      data.stageKey === "feedback_video"
        ? `[Journey Stage: Feedback & Video]\nPortal: ${match.title} (${meta.portalUid})\nRating: ${data.payload.feedback_rating ?? 5}/5\nVideo URL: ${data.payload.video_url || "N/A"}\nFeedback: ${data.payload.feedback_text || ""}`
        : `[Journey Stage: Agreement & Approval]\nPortal: ${match.title} (${meta.portalUid})\nApproved By: ${data.payload.approved_by || "Client"}`;

    await supabase.from("contacts").insert({
      name: data.payload.approved_by || match.title,
      business_name: match.title,
      project_details: details,
      status: "new",
    });

    const optimisticStages = meta.journeyStages.map((s) =>
      s.key === data.stageKey
        ? {
            ...s,
            ...data.payload,
            status: "completed" as const,
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }
        : s,
    );

    return {
      ok: true,
      stages: optimisticStages,
      savedViaFallback: true,
    };
  });
