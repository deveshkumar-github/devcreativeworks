import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import { adminListAllPayments } from "@/lib/admin.functions";
import { extractPortalData, generateInviteCode } from "@/lib/portal-meta";
import {
  adminDeleteClient,
  adminListClients,
  adminSaveClient,
  type ClientRecord,
  type ClientStatus,
} from "@/lib/clients.functions";
import { ImageUpload } from "@/components/admin/ImageUpload";
import {
  ConfirmDialog,
  CopyBtn,
  EmptyState,
  FieldRow,
  FilterPill,
  IconBtn,
  MetricCard,
  Modal,
  PrimaryButton,
  SaveBtn,
  SectionToolbar,
  SelectInput,
  TextArea,
  TextInput,
} from "@/components/admin/AdminUI";

const STATUS_BADGE: Record<ClientStatus, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20" },
  onboarding: { label: "Onboarding", cls: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20" },
  completed: { label: "Completed", cls: "bg-slate-100 text-slate-700 ring-1 ring-slate-600/15" },
  paused: { label: "Paused", cls: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20" },
};

const EMPTY_CLIENT: Partial<ClientRecord> = {
  name: "",
  business_name: "",
  email: "",
  phone: "",
  invite_code: "",
  assigned_portal_ids: [],
  city: "",
  category: "Business",
  status: "active",
  logo_url: "",
  notes: "",
};

export function ClientsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const listFn = useServerFn(adminListClients);
  const listPaymentsFn = useServerFn(adminListAllPayments);
  const saveFn = useServerFn(adminSaveClient);
  const deleteFn = useServerFn(adminDeleteClient);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ClientStatus>("all");
  const [editing, setEditing] = useState<Partial<ClientRecord> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ClientRecord | null>(null);

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["admin-clients"],
    queryFn: () => listFn({ data: { password } }),
  });
  const { data: portalsRaw = [] } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => listPaymentsFn({ data: { password } }),
  });
  const portals = (portalsRaw as Array<Record<string, unknown>>).map((p) => ({
    id: String(p.id ?? ""),
    title: String(p.title ?? "Untitled Portal"),
    uid: extractPortalData(p).portalUid,
  }));
  const portalMap = new Map(portals.map((p) => [p.id, p]));

  const saveMut = useMutation({
    mutationFn: (client: Partial<ClientRecord>) => saveFn({ data: { password, client } }),
    onSuccess: (_data, vars) => {
      const assignedCount = vars.assigned_portal_ids?.length ?? 0;
      toast.success(
        assignedCount > 0
          ? `Client saved & synced to ${assignedCount} portal${assignedCount > 1 ? "s" : ""}`
          : editing?.id
            ? "Client updated"
            : "Client added",
      );
      qc.invalidateQueries({ queryKey: ["admin-clients"] });
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message || "Failed to save client"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { password, id } }),
    onSuccess: () => {
      toast.success("Client removed");
      qc.invalidateQueries({ queryKey: ["admin-clients"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) => toast.error(e.message || "Failed to remove client"),
  });

  const activeCount = clients.filter((c) => c.status === "active").length;
  const onboardingCount = clients.filter((c) => c.status === "onboarding").length;
  const completedCount = clients.filter((c) => c.status === "completed").length;

  const q = search.trim().toLowerCase();
  const filtered = clients.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (!q) return true;
    return [c.name, c.business_name, c.email, c.phone, c.invite_code, c.city, c.category]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard
          label="Total Clients"
          value={String(clients.length)}
          hint="All added client records"
          icon={Users}
          tone="slate"
        />
        <MetricCard
          label="Active Clients"
          value={String(activeCount)}
          hint="Currently engaged"
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          label="Onboarding"
          value={String(onboardingCount)}
          hint="Kickoff in progress"
          icon={Clock}
          tone="blue"
        />
        <MetricCard
          label="Completed"
          value={String(completedCount)}
          hint="Delivered projects"
          icon={Building2}
          tone="violet"
        />
      </div>

      <SectionToolbar
        title="Clients"
        subtitle="Add and manage your client directory, contact details, and engagement status."
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search clients, brand, phone..."
        filters={
          <>
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              count={clients.length}
            >
              All
            </FilterPill>
            <FilterPill
              active={statusFilter === "active"}
              onClick={() => setStatusFilter("active")}
              count={activeCount}
            >
              Active
            </FilterPill>
            <FilterPill
              active={statusFilter === "onboarding"}
              onClick={() => setStatusFilter("onboarding")}
              count={onboardingCount}
            >
              Onboarding
            </FilterPill>
            <FilterPill
              active={statusFilter === "completed"}
              onClick={() => setStatusFilter("completed")}
              count={completedCount}
            >
              Completed
            </FilterPill>
            <FilterPill
              active={statusFilter === "paused"}
              onClick={() => setStatusFilter("paused")}
              count={clients.filter((c) => c.status === "paused").length}
            >
              Paused
            </FilterPill>
          </>
        }
        action={
          <PrimaryButton
            onClick={() => setEditing({ ...EMPTY_CLIENT, invite_code: generateInviteCode() })}
          >
            <Plus className="h-4 w-4" />
            Add Client
          </PrimaryButton>
        }
      />

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-500">
          Loading clients...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={clients.length === 0 ? "No clients added yet" : "No matching clients"}
          description={
            clients.length === 0
              ? "Add your first client to keep track of their business details, contact info, and status."
              : "Try adjusting your search query or status filter."
          }
          action={
            clients.length === 0 ? (
              <PrimaryButton
                onClick={() => setEditing({ ...EMPTY_CLIENT, invite_code: generateInviteCode() })}
              >
                <Plus className="h-4 w-4" /> Add First Client
              </PrimaryButton>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-[#EEF8FF]/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Client / Brand</th>
                  <th className="py-3 px-4">Phone &amp; Invite Code</th>
                  <th className="py-3 px-4">Assigned Portal(s)</th>
                  <th className="py-3 px-4">Location & Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((client) => {
                  const badge = STATUS_BADGE[client.status] ?? STATUS_BADGE.active;
                  const initials = client.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          {client.logo_url ? (
                            <img
                              src={client.logo_url}
                              alt={client.name}
                              className="h-10 w-10 rounded-xl border border-slate-200/80 object-cover bg-white shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-xl bg-[#005E46]/10 text-[#005E46] font-bold text-xs flex items-center justify-center shrink-0">
                              {initials || "CL"}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[#071B36] truncate">
                              {client.name}
                            </div>
                            {client.business_name && (
                              <div className="text-xs text-slate-500 truncate">
                                {client.business_name}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1.5 text-xs text-slate-600 min-w-[180px]">
                          {client.phone ? (
                            <div className="flex items-center gap-1.5">
                              <Phone className="h-3 w-3 text-[#005E46] shrink-0" />
                              <span className="font-medium text-slate-800">{client.phone}</span>
                              <CopyBtn text={client.phone} title="Copy phone" />
                            </div>
                          ) : (
                            <span className="text-[11px] text-amber-600 font-medium">
                              No phone added
                            </span>
                          )}
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-mono font-semibold text-orange-700 ring-1 ring-inset ring-orange-200/70">
                              <Ticket className="h-3 w-3" />
                              {client.invite_code || "—"}
                            </span>
                            {client.invite_code && (
                              <CopyBtn text={client.invite_code} title="Copy invite code" />
                            )}
                          </div>
                          {client.email ? (
                            <div className="flex items-center gap-1.5 text-slate-500">
                              <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[175px]">{client.email}</span>
                            </div>
                          ) : null}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 min-w-[160px]">
                          {(client.assigned_portal_ids ?? []).length > 0 ? (
                            (client.assigned_portal_ids ?? []).map((pid) => {
                              const portal = portalMap.get(pid);
                              if (!portal) return null;
                              return (
                                <a
                                  key={pid}
                                  href={`/client-portal/${portal.uid}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex w-fit items-center gap-1 rounded-md bg-[#EEF8FF] px-2 py-0.5 text-[11px] font-medium text-[#005E46] ring-1 ring-inset ring-[#005E46]/15 hover:bg-[#005E46]/10 transition"
                                >
                                  <span className="truncate max-w-[150px]">{portal.title}</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </a>
                              );
                            })
                          ) : (
                            <span className="text-xs text-slate-400">Not assigned</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-1 text-xs">
                          {client.city ? (
                            <div className="inline-flex items-center gap-1 text-slate-700 font-medium">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {client.city}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                          <div>
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {client.category || "Business"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <IconBtn onClick={() => setEditing({ ...client })} title="Edit client">
                            <Pencil className="h-3.5 w-3.5" />
                          </IconBtn>
                          <IconBtn
                            onClick={() => setConfirmDelete(client)}
                            title="Delete client"
                            variant="danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </IconBtn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Client Modal */}
      {editing && (
        <Modal
          onClose={() => setEditing(null)}
          title={editing.id ? "Edit Client" : "Add New Client"}
          subtitle="Store client contact information, brand name, and engagement status."
          size="lg"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.name?.trim()) {
                toast.error("Client name is required");
                return;
              }
              saveMut.mutate(editing);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldRow label="Client Name *">
                <TextInput
                  value={editing.name ?? ""}
                  onChange={(v) => setEditing({ ...editing, name: v })}
                  placeholder="e.g. Rajesh Sharma"
                  required
                />
              </FieldRow>

              <FieldRow label="Business / Brand Name">
                <TextInput
                  value={editing.business_name ?? ""}
                  onChange={(v) => setEditing({ ...editing, business_name: v })}
                  placeholder="e.g. Sharma Textiles"
                />
              </FieldRow>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldRow label="Phone / WhatsApp" hint="Used for Client Portal login">
                <TextInput
                  value={editing.phone ?? ""}
                  onChange={(v) => setEditing({ ...editing, phone: v })}
                  placeholder="e.g. 9876543210"
                />
              </FieldRow>

              <FieldRow label="Invite & Referral Code" hint="Auto-generated">
                <div className="flex items-center gap-1.5">
                  <TextInput
                    value={editing.invite_code ?? ""}
                    onChange={(v) =>
                      setEditing({
                        ...editing,
                        invite_code: v.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                      })
                    }
                    placeholder="ERXY"
                  />
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, invite_code: generateInviteCode() })}
                    title="Generate new invite code"
                    className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </FieldRow>
            </div>

            <FieldRow label="Email Address">
              <TextInput
                type="email"
                value={editing.email ?? ""}
                onChange={(v) => setEditing({ ...editing, email: v })}
                placeholder="e.g. rajesh@brand.in"
              />
            </FieldRow>

            <div className="rounded-xl border border-[#005E46]/15 bg-[#EEF8FF]/60 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#071B36]">
                  <KeyRound className="h-3.5 w-3.5 text-[#005E46]" />
                  Assign Client Portal(s)
                </span>
                <span className="text-[11px] text-slate-500">
                  Syncs phone &amp; invite code automatically
                </span>
              </div>
              {portals.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No portals created yet. Create one in the Payments tab first.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {portals.map((portal) => {
                    const selected = (editing.assigned_portal_ids ?? []).includes(portal.id);
                    return (
                      <label
                        key={portal.id}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition ${
                          selected
                            ? "border-[#005E46] bg-white text-[#071B36] font-semibold shadow-2xs"
                            : "border-slate-200/80 bg-white/70 text-slate-600 hover:bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(e) => {
                            const current = editing.assigned_portal_ids ?? [];
                            const next = e.target.checked
                              ? [...current, portal.id]
                              : current.filter((id) => id !== portal.id);
                            setEditing({ ...editing, assigned_portal_ids: next });
                          }}
                          className="h-3.5 w-3.5 accent-[#005E46] rounded"
                        />
                        <span className="truncate">{portal.title}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldRow label="City / Location">
                <TextInput
                  value={editing.city ?? ""}
                  onChange={(v) => setEditing({ ...editing, city: v })}
                  placeholder="e.g. Jaipur, RJ"
                />
              </FieldRow>

              <FieldRow label="Category">
                <SelectInput
                  value={editing.category ?? "Business"}
                  onChange={(v) => setEditing({ ...editing, category: v })}
                >
                  <option value="Business">Local Business</option>
                  <option value="Startup">Startup</option>
                  <option value="E-Commerce">E-Commerce</option>
                  <option value="School / Education">School / Education</option>
                  <option value="Temple / Trust">Temple / Trust</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Other">Other</option>
                </SelectInput>
              </FieldRow>

              <FieldRow label="Status">
                <SelectInput
                  value={editing.status ?? "active"}
                  onChange={(v) => setEditing({ ...editing, status: v as ClientStatus })}
                >
                  <option value="active">Active</option>
                  <option value="onboarding">Onboarding</option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                </SelectInput>
              </FieldRow>
            </div>

            <FieldRow label="Client Logo / Photo (Optional)">
              <ImageUpload
                password={password}
                value={editing.logo_url ?? ""}
                onChange={(url) => setEditing({ ...editing, logo_url: url })}
              />
            </FieldRow>

            <FieldRow label="Internal Notes">
              <TextArea
                rows={3}
                value={editing.notes ?? ""}
                onChange={(v) => setEditing({ ...editing, notes: v })}
                placeholder="Project scope, preferences, or follow-up notes..."
              />
            </FieldRow>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <SaveBtn
                saving={saveMut.isPending}
                label={editing.id ? "Update Client" : "Add Client"}
              />
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && deleteMut.mutate(confirmDelete.id)}
        busy={deleteMut.isPending}
        title="Delete Client"
        description={`Remove "${confirmDelete?.name ?? ""}" from your client directory?`}
        confirmLabel="Delete Client"
      />
    </div>
  );
}
