import { createServerFn } from "@tanstack/react-start";

export const getPaymentBySlug = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => d)
  .handler(async ({ data }) => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: row, error } = await supabase
      .from("payments")
      .select("*")
      .eq("slug", data.slug)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) return null;
    const { data: sessions, error: se } = await supabase
      .from("sessions")
      .select("*")
      .eq("payment_id", row.id)
      .order("scheduled_at", { ascending: true });
    if (se) throw new Error(se.message);
    return { ...row, sessions: sessions ?? [] };
  });
