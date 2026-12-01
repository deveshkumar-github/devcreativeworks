import { createServerFn } from "@tanstack/react-start";

export const DISCOUNT_CODES_ID = "00000000-0000-4000-8000-000000000002";
export const DISCOUNT_CODES_SLUG = "__dcw_discount_codes__";

export type DiscountType = "percent" | "fixed";

export type DiscountCode = {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  max_discount?: number | null;
  min_amount?: number | null;
  expires_at?: string | null;
  description?: string;
  is_active: boolean;
  created_at: string;
};

export type AppliedDiscount = {
  code: string;
  type: DiscountType;
  value: number;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  description?: string;
};

function clean(message: string) {
  return message.includes("Invalid admin password") ? "Invalid admin password" : message;
}

function parseCodesRow(row: Record<string, unknown> | null | undefined): DiscountCode[] {
  if (!row) return [];
  const notes = Array.isArray(row.dashboard_notes)
    ? (row.dashboard_notes as Array<{ title?: string; body?: string }>)
    : [];
  const marker = notes.find((n) => n?.title === DISCOUNT_CODES_SLUG);
  if (!marker?.body) return [];

  try {
    const parsed = JSON.parse(marker.body);
    return Array.isArray(parsed) ? (parsed as DiscountCode[]) : [];
  } catch {
    return [];
  }
}

function isDiscountCurrentlyActive(d: DiscountCode): boolean {
  if (!d || !d.is_active) return false;
  if (d.expires_at) {
    const exp = new Date(d.expires_at).getTime();
    if (!Number.isNaN(exp) && exp < Date.now()) return false;
  }
  return Number(d.value) > 0;
}

export function computeDiscount(discount: DiscountCode, originalAmount: number): AppliedDiscount {
  const base = Math.max(0, Number(originalAmount) || 0);
  let cut = 0;

  if (discount.type === "percent") {
    cut = Math.round((base * Number(discount.value || 0)) / 100);
    if (discount.max_discount && Number(discount.max_discount) > 0) {
      cut = Math.min(cut, Number(discount.max_discount));
    }
  } else {
    cut = Math.round(Number(discount.value || 0));
  }

  // Keep UPI payable at least ₹1 if originalAmount > 0 (or ₹0 when base is 0)
  const maxAllowedCut = base > 1 ? base - 1 : base;
  const discountAmount = Math.max(0, Math.min(cut, maxAllowedCut));
  const finalAmount = Math.max(0, base - discountAmount);

  return {
    code: discount.code,
    type: discount.type,
    value: discount.value,
    originalAmount: base,
    discountAmount,
    finalAmount,
    description: discount.description,
  };
}

async function readCodesPublic(): Promise<DiscountCode[]> {
  const { getPublicDb } = await import("@/lib/public-db.server");
  const supabase = getPublicDb();
  const { data, error } = await supabase
    .from("payments")
    .select("id, slug, status, dashboard_notes")
    .eq("slug", DISCOUNT_CODES_SLUG)
    .eq("status", "active")
    .maybeSingle();
  if (error) return [];
  return parseCodesRow(data as unknown as Record<string, unknown> | null);
}

async function writeCodesAdmin(password: string, codes: DiscountCode[]): Promise<DiscountCode[]> {
  const { getPublicDb } = await import("@/lib/public-db.server");
  const supabase = getPublicDb();
  const { error } = await supabase.rpc("admin_upsert", {
    p_password: password,
    p_table: "payments",
    p_row: {
      id: DISCOUNT_CODES_ID,
      slug: DISCOUNT_CODES_SLUG,
      title: "__DCW_DISCOUNT_CODES__",
      status: "active",
      total_amount: 0,
      payment_locked: true,
      dashboard_enabled: false,
      installments: [],
      dashboard_pages: [],
      dashboard_notes: [
        {
          title: DISCOUNT_CODES_SLUG,
          body: JSON.stringify(codes),
          tone: "info",
        },
      ],
    } as never,
  });
  if (error) throw new Error(clean(error.message));
  return codes;
}

export const getActiveDiscountMeta = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ hasActiveCodes: boolean; activeCount: number }> => {
    const all = await readCodesPublic();
    const active = all.filter(isDiscountCurrentlyActive);
    return {
      hasActiveCodes: active.length > 0,
      activeCount: active.length,
    };
  },
);

export const validateDiscountCode = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string; amount: number }) => d)
  .handler(async ({ data }): Promise<AppliedDiscount> => {
    const cleanCode = (data.code || "").trim().toUpperCase();
    const amount = Number(data.amount) || 0;
    if (!cleanCode) {
      throw new Error("Please enter a discount code.");
    }
    if (amount <= 0) {
      throw new Error("Enter or select a payment amount before applying a discount code.");
    }

    const all = await readCodesPublic();
    const match = all.find((c) => c.code.trim().toUpperCase() === cleanCode);
    if (!match) {
      throw new Error(`Discount code "${cleanCode}" was not found.`);
    }
    if (!match.is_active) {
      throw new Error(`Discount code "${cleanCode}" is currently inactive.`);
    }
    if (match.expires_at) {
      const exp = new Date(match.expires_at).getTime();
      if (!Number.isNaN(exp) && exp < Date.now()) {
        throw new Error(`Discount code "${cleanCode}" has expired.`);
      }
    }
    if (match.min_amount && Number(match.min_amount) > 0 && amount < Number(match.min_amount)) {
      throw new Error(
        `Minimum payment of ₹${Number(match.min_amount).toLocaleString("en-IN")} required for "${cleanCode}".`,
      );
    }

    return computeDiscount(match, amount);
  });

export const adminListDiscountCodes = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }): Promise<DiscountCode[]> => {
    const { getPublicDb } = await import("@/lib/public-db.server");
    const supabase = getPublicDb();
    const { data: rows, error } = await supabase.rpc("admin_list", {
      p_password: data.password,
      p_table: "payments",
      p_filter_col: "slug",
      p_filter_val: DISCOUNT_CODES_SLUG,
    });
    if (error) throw new Error(clean(error.message));
    const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
    return parseCodesRow(list[0]);
  });

export const adminSaveDiscountCode = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      password: string;
      item: {
        id?: string;
        code: string;
        type: DiscountType;
        value: number;
        max_discount?: number | null;
        min_amount?: number | null;
        expires_at?: string | null;
        description?: string;
        is_active: boolean;
      };
    }) => d,
  )
  .handler(async ({ data }): Promise<DiscountCode[]> => {
    const code = data.item.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (!code || code.length < 2) {
      throw new Error("Discount code must be at least 2 characters.");
    }
    const value = Number(data.item.value) || 0;
    if (value <= 0) {
      throw new Error("Discount value must be greater than 0.");
    }
    if (data.item.type === "percent" && value > 99) {
      throw new Error("Percentage discount cannot exceed 99%.");
    }

    const existing = await adminListDiscountCodes({ data: { password: data.password } });
    const targetId = data.item.id || `dsc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const duplicate = existing.find((c) => c.code.toUpperCase() === code && c.id !== targetId);
    if (duplicate) {
      throw new Error(`Discount code "${code}" already exists.`);
    }

    const nextItem: DiscountCode = {
      id: targetId,
      code,
      type: data.item.type,
      value,
      max_discount:
        data.item.max_discount && Number(data.item.max_discount) > 0
          ? Number(data.item.max_discount)
          : null,
      min_amount:
        data.item.min_amount && Number(data.item.min_amount) > 0
          ? Number(data.item.min_amount)
          : null,
      expires_at: data.item.expires_at ? data.item.expires_at : null,
      description: data.item.description?.trim() || "",
      is_active: Boolean(data.item.is_active),
      created_at: existing.find((c) => c.id === targetId)?.created_at || new Date().toISOString(),
    };

    const nextList = existing.some((c) => c.id === targetId)
      ? existing.map((c) => (c.id === targetId ? nextItem : c))
      : [nextItem, ...existing];

    return writeCodesAdmin(data.password, nextList);
  });

export const adminToggleDiscountCode = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; id: string; is_active: boolean }) => d)
  .handler(async ({ data }): Promise<DiscountCode[]> => {
    const existing = await adminListDiscountCodes({ data: { password: data.password } });
    const nextList = existing.map((c) =>
      c.id === data.id ? { ...c, is_active: data.is_active } : c,
    );
    return writeCodesAdmin(data.password, nextList);
  });

export const adminDeleteDiscountCode = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; id: string }) => d)
  .handler(async ({ data }): Promise<DiscountCode[]> => {
    const existing = await adminListDiscountCodes({ data: { password: data.password } });
    const nextList = existing.filter((c) => c.id !== data.id);
    return writeCodesAdmin(data.password, nextList);
  });
