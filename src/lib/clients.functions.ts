import { createServerFn } from "@tanstack/react-start";
import {
  extractPortalData,
  generateInviteCode,
  packPortalNotes,
  parsePhoneList,
} from "@/lib/portal-meta";

export const CLIENTS_STORE_ID = "00000000-0000-4000-8000-000000000004";
export const CLIENTS_STORE_SLUG = "__dcw_clients_directory__";
const CLIENTS_STORE_MARKER = "__DCW_CLIENTS_DIRECTORY__";

export type ClientStatus = "active" | "onboarding" | "completed" | "paused";

export type ClientRecord = {
  id: string;
  name: string;
  business_name: string;
  email: string;
  phone: string;
  invite_code: string;
  assigned_portal_ids: string[];
  city: string;
  category: string;
  status: ClientStatus;
  logo_url: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

function clean(message: string) {
  return message.includes("Invalid admin password") ? "Invalid admin password" : message;
}

function parseClientsFromRow(row: Record<string, unknown> | null | undefined): ClientRecord[] {
  if (!row) return [];
  const notes = Array.isArray(row.dashboard_notes)
    ? (row.dashboard_notes as Array<{ title?: string; body?: string }>)
    : [];
  const marker = notes.find((n) => n?.title === CLIENTS_STORE_MARKER);
  if (!marker?.body) return [];

  try {
    const parsed = JSON.parse(marker.body);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Array<Partial<ClientRecord>>).map((c) => ({
      id: String(c.id ?? ""),
      name: String(c.name ?? ""),
      business_name: String(c.business_name ?? ""),
      email: String(c.email ?? ""),
      phone: String(c.phone ?? ""),
      invite_code: String(c.invite_code ?? "")
        .trim()
        .toUpperCase(),
      assigned_portal_ids: Array.isArray(c.assigned_portal_ids)
        ? c.assigned_portal_ids.map((id) => String(id)).filter(Boolean)
        : [],
      city: String(c.city ?? ""),
      category: String(c.category ?? "Business"),
      status: (c.status as ClientStatus) || "active",
      logo_url: String(c.logo_url ?? ""),
      notes: String(c.notes ?? ""),
      created_at: String(c.created_at ?? ""),
      updated_at: String(c.updated_at ?? ""),
    }));
  } catch {
    return [];
  }
}

async function fetchClientsInternal(password: string): Promise<ClientRecord[]> {
  const { getPublicDb } = await import("@/lib/public-db.server");
  const supabase = getPublicDb();
  const { data: rows, error } = await supabase.rpc("admin_list", {
    p_password: password,
    p_table: "payments",
    p_filter_col: "slug",
    p_filter_val: CLIENTS_STORE_SLUG,
  });
  if (error) throw new Error(clean(error.message));
  const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
  return parseClientsFromRow(list[0]);
}

async function persistClientsInternal(password: string, clients: ClientRecord[]) {
  const { getPublicDb } = await import("@/lib/public-db.server");
  const supabase = getPublicDb();

  const { error } = await supabase.rpc("admin_upsert", {
    p_password: password,
    p_table: "payments",
    p_row: {
      id: CLIENTS_STORE_ID,
      slug: CLIENTS_STORE_SLUG,
      title: "Clients Directory (System)",
      description: "Internal DCW admin clients directory store",
      total_amount: 0,
      paid_amount: 0,
      status: "active",
      dashboard_enabled: false,
      installments: [],
      dashboard_notes: [
        {
          title: CLIENTS_STORE_MARKER,
          body: JSON.stringify(clients),
          tone: "info",
        },
      ],
    } as never,
  });

  if (error) throw new Error(clean(error.message));
}

export const adminListClients = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }): Promise<ClientRecord[]> => {
    const clients = await fetchClientsInternal(data.password);
    return [...clients].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  });

export const adminSaveClient = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; client: Partial<ClientRecord> }) => d)
  .handler(async ({ data }): Promise<ClientRecord[]> => {
    const existing = await fetchClientsInternal(data.password);
    const now = new Date().toISOString();
    const incoming = data.client;
    const id = incoming.id?.trim() || crypto.randomUUID();
    const prev = existing.find((c) => c.id === id);

    const normalized: ClientRecord = {
      id,
      name: (incoming.name ?? "").trim(),
      business_name: (incoming.business_name ?? "").trim(),
      email: (incoming.email ?? "").trim(),
      phone: (incoming.phone ?? "").trim(),
      invite_code:
        (incoming.invite_code ?? "").trim().toUpperCase() ||
        prev?.invite_code ||
        generateInviteCode(),
      assigned_portal_ids: Array.from(
        new Set(
          (Array.isArray(incoming.assigned_portal_ids) ? incoming.assigned_portal_ids : [])
            .map((pid) => String(pid).trim())
            .filter(Boolean),
        ),
      ),
      city: (incoming.city ?? "").trim(),
      category: (incoming.category ?? "").trim() || "Business",
      status: (incoming.status as ClientStatus) || "active",
      logo_url: (incoming.logo_url ?? "").trim(),
      notes: (incoming.notes ?? "").trim(),
      created_at: prev?.created_at || incoming.created_at || now,
      updated_at: now,
    };

    if (!normalized.name) {
      throw new Error("Client name is required");
    }

    const updated = prev
      ? existing.map((c) => (c.id === id ? normalized : c))
      : [normalized, ...existing];

    await persistClientsInternal(data.password, updated);

    if (normalized.assigned_portal_ids.length > 0) {
      const { getPublicDb } = await import("@/lib/public-db.server");
      const supabase = getPublicDb();
      const { data: paymentRows, error: listErr } = await supabase.rpc("admin_list", {
        p_password: data.password,
        p_table: "payments",
        p_order: "created_at",
        p_asc: false,
      });
      if (listErr) throw new Error(clean(listErr.message));

      const clientPhones = parsePhoneList(normalized.phone);
      const rowsById = new Map<string, Record<string, unknown>>();
      for (const r of (paymentRows ?? []) as Array<Record<string, unknown>>) {
        if (typeof r.id === "string") rowsById.set(r.id, r);
      }

      for (const portalId of normalized.assigned_portal_ids) {
        const portalRow = rowsById.get(portalId);
        if (!portalRow) continue;
        const ex = extractPortalData(portalRow);
        const mergedPhones =
          clientPhones.length > 0
            ? Array.from(new Set([...clientPhones, ...ex.clientPhones]))
            : ex.clientPhones;
        const nextNotes = packPortalNotes(ex.visibleNotes, {
          portal_uid: ex.portalUid,
          invite_code: normalized.invite_code,
          client_phones: mergedPhones,
          referral_code: normalized.invite_code,
          referral_created_at: ex.referralCreatedAt,
          referral_snapshots: ex.referralSnapshots,
          referral_earnings: ex.referralEarnings,
          journey_stages: ex.journeyStages,
          payment_proofs: ex.paymentProofs,
          proofs_reset_at: ex.proofsResetAt ?? undefined,
          welcome_new_mode: ex.welcomeNewMode,
          upi_qr_url: ex.upiQrUrl || undefined,
        });

        const { error: upsertErr } = await supabase.rpc("admin_upsert", {
          p_password: data.password,
          p_table: "payments",
          p_row: {
            id: portalId,
            client_phone: mergedPhones.join(", "),
            invite_code: normalized.invite_code,
            referral_code: normalized.invite_code,
            dashboard_notes: nextNotes,
          } as never,
        });
        if (upsertErr) throw new Error(clean(upsertErr.message));
      }
    }

    return updated;
  });

export const adminDeleteClient = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; id: string }) => d)
  .handler(async ({ data }): Promise<ClientRecord[]> => {
    const existing = await fetchClientsInternal(data.password);
    const updated = existing.filter((c) => c.id !== data.id);
    await persistClientsInternal(data.password, updated);
    return updated;
  });
