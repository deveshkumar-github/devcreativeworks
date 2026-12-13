import { createServerFn } from "@tanstack/react-start";

export const STACKING_SECTIONS_ID = "00000000-0000-4000-8000-000000000003";
export const STACKING_SECTIONS_SLUG = "__dcw_stacking_sections__";
const STACKING_SECTIONS_MARKER = "__DCW_STACKING_SECTIONS__";

export type StackingIntegrationLogo = {
  name: string;
  logo_url: string;
};

export type StackingFeatureSection = {
  id: string;
  category: string;
  heading: string;
  highlighted_heading: string;
  description: string;
  image_url: string;
  integration_logos: StackingIntegrationLogo[];
  achievement: string;
  achievement_description: string;
  primary_button_text: string;
  primary_button_url: string;
  secondary_button_text: string;
  secondary_button_url: string;
  background_color: string;
  accent_color: string;
  text_color: string;
  image_position: "left" | "right";
  display_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
};

export type StackingSectionsStore = {
  draft: StackingFeatureSection[];
  published: StackingFeatureSection[];
  updatedAt: string | null;
  publishedAt: string | null;
};

export const CLAY_PALETTE_SWATCHES = [
  { label: "Light Blue", value: "#EEF8FF" },
  { label: "Soft Peach", value: "#FFF0EB" },
  { label: "Light Lavender", value: "#F3F0FF" },
  { label: "Soft Cream", value: "#F5F0E5" },
  { label: "Dark Navy", value: "#071B36" },
  { label: "Electric Blue", value: "#4058F5" },
  { label: "Warm Orange", value: "#B84B19" },
  { label: "Pure White", value: "#FFFFFF" },
] as const;

export const DEFAULT_STACKING_SECTIONS: StackingFeatureSection[] = [
  {
    id: "dcw-stack-web-architecture",
    category: "WEB ARCHITECTURE",
    heading: "High-converting websites engineered for speed and clarity.",
    highlighted_heading: "speed and clarity.",
    description:
      "We craft flagship marketing sites, interactive product showcases, and responsive web platforms that turn first-time visitors into qualified clients.",
    image_url: "",
    integration_logos: [],
    achievement: "99+ Lighthouse",
    achievement_description: "Core Web Vitals across desktop and mobile",
    primary_button_text: "Start a Project",
    primary_button_url: "#contact",
    secondary_button_text: "Explore Our Work",
    secondary_button_url: "#work",
    background_color: "#EEF8FF",
    accent_color: "#4058F5",
    text_color: "#071B36",
    image_position: "right",
    display_order: 0,
    is_visible: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "dcw-stack-brand-systems",
    category: "BRAND & UI/UX SYSTEMS",
    heading: "Distinctive brand identities and intuitive product interfaces.",
    highlighted_heading: "intuitive product interfaces.",
    description:
      "From visual design systems to conversion-focused UX flows, every touchpoint is thoughtfully composed so your brand stands apart in crowded markets.",
    image_url: "",
    integration_logos: [],
    achievement: "3.2x",
    achievement_description: "Average lift in client engagement post-redesign",
    primary_button_text: "Book a Discovery Call",
    primary_button_url: "#book",
    secondary_button_text: "See Case Studies",
    secondary_button_url: "#work",
    background_color: "#FFF0EB",
    accent_color: "#B84B19",
    text_color: "#071B36",
    image_position: "right",
    display_order: 1,
    is_visible: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "dcw-stack-ai-automation",
    category: "AI & WORKFLOW AUTOMATION",
    heading: "Intelligent software and AI workflows built to scale operations.",
    highlighted_heading: "built to scale operations.",
    description:
      "Connect your CRM, client portals, payments, and custom AI assistants into unified web applications that eliminate manual busywork.",
    image_url: "",
    integration_logos: [],
    achievement: "40+ hrs/mo",
    achievement_description: "Manual team workload automated per client",
    primary_button_text: "Automate With DCW",
    primary_button_url: "#contact",
    secondary_button_text: "Talk to Engineering",
    secondary_button_url: "#book",
    background_color: "#F3F0FF",
    accent_color: "#4058F5",
    text_color: "#071B36",
    image_position: "right",
    display_order: 2,
    is_visible: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "dcw-stack-growth-portals",
    category: "DIGITAL GROWTH & PORTALS",
    heading: "Dedicated client portals, launch pipelines and measurable growth.",
    highlighted_heading: "measurable growth.",
    description:
      "Track milestones, deliverables, UPI/card settlements, and ongoing optimization in real time — giving your team total confidence from kickoff to launch.",
    image_url: "",
    integration_logos: [],
    achievement: "100%",
    achievement_description: "Transparent milestone & launch tracking",
    primary_button_text: "Launch Your Brand",
    primary_button_url: "#contact",
    secondary_button_text: "Client Portal",
    secondary_button_url: "/client-portal",
    background_color: "#F5F0E5",
    accent_color: "#B84B19",
    text_color: "#071B36",
    image_position: "right",
    display_order: 3,
    is_visible: true,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
  },
];

function clean(message: string) {
  return message.includes("Invalid admin password") ? "Invalid admin password" : message;
}

export function normalizeSection(
  raw: Partial<StackingFeatureSection>,
  index: number,
): StackingFeatureSection {
  const now = new Date().toISOString();
  const logos = Array.isArray(raw.integration_logos)
    ? raw.integration_logos
        .filter((l) => l && typeof l.logo_url === "string" && l.logo_url.trim())
        .map((l) => ({
          name: typeof l.name === "string" ? l.name.trim() : "",
          logo_url: l.logo_url.trim(),
        }))
    : [];

  return {
    id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : crypto.randomUUID(),
    category: typeof raw.category === "string" ? raw.category : "FEATURE",
    heading: typeof raw.heading === "string" ? raw.heading : "",
    highlighted_heading: typeof raw.highlighted_heading === "string" ? raw.highlighted_heading : "",
    description: typeof raw.description === "string" ? raw.description : "",
    image_url: typeof raw.image_url === "string" ? raw.image_url.trim() : "",
    integration_logos: logos,
    achievement: typeof raw.achievement === "string" ? raw.achievement : "",
    achievement_description:
      typeof raw.achievement_description === "string" ? raw.achievement_description : "",
    primary_button_text: typeof raw.primary_button_text === "string" ? raw.primary_button_text : "",
    primary_button_url:
      typeof raw.primary_button_url === "string" ? raw.primary_button_url : "#contact",
    secondary_button_text:
      typeof raw.secondary_button_text === "string" ? raw.secondary_button_text : "",
    secondary_button_url:
      typeof raw.secondary_button_url === "string" ? raw.secondary_button_url : "",
    background_color:
      typeof raw.background_color === "string" && raw.background_color.trim()
        ? raw.background_color.trim()
        : "#EEF8FF",
    accent_color:
      typeof raw.accent_color === "string" && raw.accent_color.trim()
        ? raw.accent_color.trim()
        : "#4058F5",
    text_color:
      typeof raw.text_color === "string" && raw.text_color.trim()
        ? raw.text_color.trim()
        : "#071B36",
    image_position: raw.image_position === "left" ? "left" : "right",
    display_order: typeof raw.display_order === "number" ? raw.display_order : index,
    is_visible: typeof raw.is_visible === "boolean" ? raw.is_visible : true,
    created_at: typeof raw.created_at === "string" && raw.created_at ? raw.created_at : now,
    updated_at: typeof raw.updated_at === "string" && raw.updated_at ? raw.updated_at : now,
  };
}

function sortSections(sections: StackingFeatureSection[]): StackingFeatureSection[] {
  return [...sections]
    .sort((a, b) => a.display_order - b.display_order)
    .map((item, idx) => ({ ...item, display_order: idx }));
}

function parseStoreFromRow(row: Record<string, unknown> | null | undefined): StackingSectionsStore {
  if (!row) {
    return {
      draft: DEFAULT_STACKING_SECTIONS,
      published: DEFAULT_STACKING_SECTIONS,
      updatedAt: null,
      publishedAt: null,
    };
  }
  const notes = Array.isArray(row.dashboard_notes)
    ? (row.dashboard_notes as Array<{ title?: string; body?: string }>)
    : [];
  const marker = notes.find((n) => n?.title === STACKING_SECTIONS_MARKER);
  if (!marker?.body) {
    return {
      draft: DEFAULT_STACKING_SECTIONS,
      published: DEFAULT_STACKING_SECTIONS,
      updatedAt: null,
      publishedAt: null,
    };
  }

  try {
    const parsed = JSON.parse(marker.body) as Partial<StackingSectionsStore>;
    const published = Array.isArray(parsed.published)
      ? sortSections(parsed.published.map((s, i) => normalizeSection(s, i)))
      : DEFAULT_STACKING_SECTIONS;
    const draft = Array.isArray(parsed.draft)
      ? sortSections(parsed.draft.map((s, i) => normalizeSection(s, i)))
      : published;
    return {
      draft,
      published,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
      publishedAt: typeof parsed.publishedAt === "string" ? parsed.publishedAt : null,
    };
  } catch {
    return {
      draft: DEFAULT_STACKING_SECTIONS,
      published: DEFAULT_STACKING_SECTIONS,
      updatedAt: null,
      publishedAt: null,
    };
  }
}

export const getPublishedStackingSections = createServerFn({ method: "GET" }).handler(
  async (): Promise<StackingFeatureSection[]> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();

    // Try dedicated homepage_feature_sections table first if migrated
    try {
      const { data: tableRows, error: tableErr } = await supabase
        .from("homepage_feature_sections" as never)
        .select("*")
        .eq("is_visible", true)
        .eq("is_draft", false)
        .order("display_order", { ascending: true });
      if (!tableErr && Array.isArray(tableRows) && tableRows.length > 0) {
        return sortSections(
          (tableRows as Array<Partial<StackingFeatureSection>>).map((s, i) =>
            normalizeSection(s, i),
          ),
        );
      }
    } catch {
      // Fall back to payments config store when dedicated table is not yet migrated
    }

    const { data, error } = await supabase
      .from("payments")
      .select("id, slug, status, dashboard_notes")
      .eq("slug", STACKING_SECTIONS_SLUG)
      .eq("status", "active")
      .maybeSingle();

    if (error) {
      return DEFAULT_STACKING_SECTIONS.filter((s) => s.is_visible);
    }

    const store = parseStoreFromRow(data as unknown as Record<string, unknown> | null);
    return store.published.filter((s) => s.is_visible);
  },
);

export const adminGetStackingSections = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }): Promise<StackingSectionsStore> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_filter_col: "slug",
      p_filter_val: STACKING_SECTIONS_SLUG,
    });
    if (error) throw new Error(clean(error.message));
    const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
    return parseStoreFromRow(list[0]);
  });

async function persistStackingStore(password: string, store: StackingSectionsStore) {
  const { getPublicDb } = await import("@/lib/public-db.server");
  const supabase = getPublicDb();

  const { error } = await supabase.rpc("admin_upsert", {
    p_password: password,
    p_table: "payments",
    p_row: {
      id: STACKING_SECTIONS_ID,
      slug: STACKING_SECTIONS_SLUG,
      title: "Homepage Stacking Sections (System)",
      description: "Internal DCW homepage stacking feature sections store",
      total_amount: 0,
      paid_amount: 0,
      status: "active",
      dashboard_enabled: false,
      installments: [],
      dashboard_notes: [
        {
          title: STACKING_SECTIONS_MARKER,
          body: JSON.stringify(store),
          tone: "info",
        },
      ],
    } as never,
  });

  if (error) throw new Error(clean(error.message));
}

export const adminSaveStackingDraft = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; sections: StackingFeatureSection[] }) => d)
  .handler(async ({ data }): Promise<StackingSectionsStore> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_filter_col: "slug",
      p_filter_val: STACKING_SECTIONS_SLUG,
    });
    if (error) throw new Error(clean(error.message));
    const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
    const existing = parseStoreFromRow(list[0]);

    const now = new Date().toISOString();
    const nextDraft = sortSections(
      data.sections.map((s, idx) => normalizeSection({ ...s, updated_at: now }, idx)),
    );

    const nextStore: StackingSectionsStore = {
      draft: nextDraft,
      published: existing.published,
      updatedAt: now,
      publishedAt: existing.publishedAt,
    };

    await persistStackingStore(data.password, nextStore);
    return nextStore;
  });

export const adminPublishStackingSections = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; sections: StackingFeatureSection[] }) => d)
  .handler(async ({ data }): Promise<StackingSectionsStore> => {
    const now = new Date().toISOString();
    const normalized = sortSections(
      data.sections.map((s, idx) => normalizeSection({ ...s, updated_at: now }, idx)),
    );

    const nextStore: StackingSectionsStore = {
      draft: normalized,
      published: normalized,
      updatedAt: now,
      publishedAt: now,
    };

    await persistStackingStore(data.password, nextStore);
    return nextStore;
  });
