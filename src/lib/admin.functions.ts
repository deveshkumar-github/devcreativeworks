import { createServerFn } from "@tanstack/react-start";
import { uploadBase64ImageToCloudinary } from "@/lib/cloudinary";

// All admin actions are checked by the database itself against the stored
// admin password, so no secret backend key is required on any host.

type Table =
  | "projects"
  | "services"
  | "testimonials"
  | "contacts"
  | "client_logos"
  | "payments"
  | "sessions"
  | "referrals"
  | "referrers";

async function db() {
  const { getPublicDb } = await import("@/lib/public-db.server");
  return getPublicDb();
}

function clean(message: string) {
  return message.includes("Invalid admin password") ? "Invalid admin password" : message;
}

async function list(
  password: string,
  table: Table,
  order: string,
  asc: boolean,
  filterCol?: string,
  filterVal?: string,
) {
  const supabase = await db();
  const { data, error } = await supabase.rpc("admin_list", {
    p_password: password,
    p_table: table,
    p_order: order,
    p_asc: asc,
    ...(filterCol ? { p_filter_col: filterCol, p_filter_val: filterVal ?? "" } : {}),
  });
  if (error) throw new Error(clean(error.message));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []) as any[];
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    const supabase = await db();
    const { data: ok, error } = await supabase.rpc("admin_check", { p_password: data.password });
    if (error) throw new Error(error.message);
    if (!ok) throw new Error("Invalid admin password");
    return { ok: true, token: "dcw-admin-" + Date.now() };
  });

export const adminUpsert = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; table: Table; row: Record<string, unknown> }) => d)
  .handler(async ({ data }) => {
    const supabase = await db();
    const { data: res, error } = await supabase.rpc("admin_upsert", {
      p_password: data.password,
      p_table: data.table,
      p_row: data.row as never,
    });
    if (error) throw new Error(clean(error.message));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return res as any;
  });

export const adminDelete = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; table: Table; id: string }) => d)
  .handler(async ({ data }) => {
    const supabase = await db();
    const { error } = await supabase.rpc("admin_delete", {
      p_password: data.password,
      p_table: data.table,
      p_id: data.id,
    });
    if (error) throw new Error(clean(error.message));
    return { ok: true };
  });

export const adminListContacts = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "contacts", "created_at", false));

export const adminListAllProjects = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "projects", "sort_order", true));

export const adminListAllServices = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "services", "sort_order", true));

export const adminListAllTestimonials = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "testimonials", "sort_order", true));

export const adminListAllClientLogos = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "client_logos", "sort_order", true));

export const adminListAllPayments = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    const rows = await list(data.password, "payments", "created_at", false);
    return rows.filter(
      (r) =>
        r?.slug !== "__dcw_site_settings__" &&
        r?.slug !== "__dcw_discount_codes__" &&
        r?.slug !== "__dcw_stacking_sections__" &&
        r?.slug !== "__dcw_clients_directory__",
    );
  });

export const adminListSessions = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; payment_id: string }) => d)
  .handler(async ({ data }) =>
    list(data.password, "sessions", "scheduled_at", true, "payment_id", data.payment_id),
  );

export const adminListReferrers = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "referrers", "created_at", false));

export const adminListReferrals = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => list(data.password, "referrals", "created_at", false));

export const adminUploadFile = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { password: string; filename: string; contentType: string; dataBase64: string }) => d,
  )
  .handler(async ({ data }) => {
    const supabase = await db();
    const ext =
      (data.filename.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: te } = await supabase.rpc("admin_create_upload", {
      p_password: data.password,
      p_path: path,
    });
    if (te) throw new Error(clean(te.message));
    if (data.contentType.startsWith("image/")) {
      const uploaded = await uploadBase64ImageToCloudinary(data.dataBase64, data.contentType);
      return { url: uploaded.url, path: uploaded.publicId };
    }
    const binary = Uint8Array.from(atob(data.dataBase64), (c) => c.charCodeAt(0));
    const { error } = await supabase.storage.from("media").upload(path, binary, {
      contentType: data.contentType || "application/octet-stream",
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data: pub } = supabase.storage.from("media").getPublicUrl(path);
    return { url: pub.publicUrl, path };
  });
