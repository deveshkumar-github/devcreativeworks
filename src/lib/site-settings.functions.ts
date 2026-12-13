import { createServerFn } from "@tanstack/react-start";

export const SITE_SETTINGS_ID = "00000000-0000-4000-8000-000000000001";
export const SITE_SETTINGS_SLUG = "__dcw_site_settings__";

export type SiteSettings = {
  comingSoonEnabled: boolean;
  headline: string;
  subheadline: string;
  logoUrl: string;
  visionImageUrl: string;
  screenshotProtectionEnabled: boolean;
  updatedAt: string | null;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  comingSoonEnabled: true,
  headline: "We are revamping our website",
  subheadline:
    "A fresh new digital experience for Dev Creative Works is launching soon. Reach out via WhatsApp or submit a quick enquiry below.",
  logoUrl: "",
  visionImageUrl: "",
  screenshotProtectionEnabled: true,
  updatedAt: null,
};

function clean(message: string) {
  return message.includes("Invalid admin password") ? "Invalid admin password" : message;
}

function parseSettingsRow(row: Record<string, unknown> | null | undefined): SiteSettings {
  if (!row) return DEFAULT_SITE_SETTINGS;
  const notes = Array.isArray(row.dashboard_notes)
    ? (row.dashboard_notes as Array<{ title?: string; body?: string }>)
    : [];
  const marker = notes.find((n) => n?.title === SITE_SETTINGS_SLUG);
  if (!marker?.body) return DEFAULT_SITE_SETTINGS;

  try {
    const parsed = JSON.parse(marker.body) as Partial<SiteSettings>;
    return {
      comingSoonEnabled:
        typeof parsed.comingSoonEnabled === "boolean"
          ? parsed.comingSoonEnabled
          : DEFAULT_SITE_SETTINGS.comingSoonEnabled,
      headline:
        typeof parsed.headline === "string" && parsed.headline.trim()
          ? parsed.headline.trim()
          : DEFAULT_SITE_SETTINGS.headline,
      subheadline:
        typeof parsed.subheadline === "string" && parsed.subheadline.trim()
          ? parsed.subheadline.trim()
          : DEFAULT_SITE_SETTINGS.subheadline,
      logoUrl: typeof parsed.logoUrl === "string" ? parsed.logoUrl.trim() : "",
      visionImageUrl: typeof parsed.visionImageUrl === "string" ? parsed.visionImageUrl.trim() : "",
      screenshotProtectionEnabled:
        typeof parsed.screenshotProtectionEnabled === "boolean"
          ? parsed.screenshotProtectionEnabled
          : DEFAULT_SITE_SETTINGS.screenshotProtectionEnabled,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export const getSiteSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteSettings> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data, error } = await supabase
      .from("payments")
      .select("id, slug, status, dashboard_notes")
      .eq("slug", SITE_SETTINGS_SLUG)
      .eq("status", "active")
      .maybeSingle();
    if (error) return DEFAULT_SITE_SETTINGS;
    return parseSettingsRow(data as unknown as Record<string, unknown> | null);
  },
);

export const adminGetSiteSettings = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }): Promise<SiteSettings> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_filter_col: "slug",
      p_filter_val: SITE_SETTINGS_SLUG,
    });
    if (error) throw new Error(clean(error.message));
    const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
    return parseSettingsRow(list[0]);
  });

export const adminSaveSiteSettings = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      password: string;
      comingSoonEnabled: boolean;
      headline?: string;
      subheadline?: string;
      logoUrl?: string;
      visionImageUrl?: string;
      screenshotProtectionEnabled?: boolean;
    }) => d,
  )
  .handler(async ({ data }): Promise<SiteSettings> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    let existing = DEFAULT_SITE_SETTINGS;
    if (
      data.headline === undefined ||
      data.subheadline === undefined ||
      data.logoUrl === undefined ||
      data.visionImageUrl === undefined ||
      data.screenshotProtectionEnabled === undefined
    ) {
      const { data: rows } = await supabase.rpc("admin_list", {
        p_password: data.password,
        p_table: "payments",
        p_filter_col: "slug",
        p_filter_val: SITE_SETTINGS_SLUG,
      });
      const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
      existing = parseSettingsRow(list[0]);
    }

    const nextSettings: SiteSettings = {
      comingSoonEnabled: Boolean(data.comingSoonEnabled),
      headline:
        data.headline !== undefined
          ? data.headline.trim() || DEFAULT_SITE_SETTINGS.headline
          : existing.headline,
      subheadline:
        data.subheadline !== undefined
          ? data.subheadline.trim() || DEFAULT_SITE_SETTINGS.subheadline
          : existing.subheadline,
      logoUrl: data.logoUrl !== undefined ? data.logoUrl.trim() : existing.logoUrl,
      visionImageUrl:
        data.visionImageUrl !== undefined ? data.visionImageUrl.trim() : existing.visionImageUrl,
      screenshotProtectionEnabled:
        data.screenshotProtectionEnabled !== undefined
          ? Boolean(data.screenshotProtectionEnabled)
          : existing.screenshotProtectionEnabled,
      updatedAt: new Date().toISOString(),
    };

    const { error } = await supabase.rpc("admin_upsert", {
      p_password: data.password,
      p_table: "payments",
      p_row: {
        id: SITE_SETTINGS_ID,
        slug: SITE_SETTINGS_SLUG,
        title: "__DCW_SITE_SETTINGS__",
        status: "active",
        total_amount: 0,
        payment_locked: true,
        dashboard_enabled: false,
        installments: [],
        dashboard_pages: [],
        dashboard_notes: [
          {
            title: SITE_SETTINGS_SLUG,
            body: JSON.stringify(nextSettings),
            tone: "info",
          },
        ],
      } as never,
    });

    if (error) throw new Error(clean(error.message));
    return nextSettings;
  });

export const submitComingSoonEnquiry = createServerFn({ method: "POST" })
  .inputValidator((d: { name: string; contact: string }) => d)
  .handler(async ({ data }) => {
    const name = data.name.trim();
    const contact = data.contact.trim();
    if (!name || !contact) {
      throw new Error("Please enter both your name and phone number.");
    }
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { error } = await supabase.from("contacts").insert({
      name,
      phone: contact,
      project_details: "[Coming Soon Page] Requested launch update / project enquiry",
      status: "new",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
