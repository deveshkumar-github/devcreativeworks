import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminDelete,
  adminListAllClientLogos,
  adminListAllProjects,
  adminListAllServices,
  adminListAllTestimonials,
  adminUpsert,
} from "@/lib/admin.functions";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  ExternalLink,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Quote,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { ImageUpload } from "@/components/admin/ImageUpload";
import {
  ConfirmDialog,
  EmptyState,
  FieldRow,
  FilterPill,
  IconBtn,
  Modal,
  PrimaryButton,
  SaveBtn,
  SectionToolbar,
  SelectInput,
  StatusBadge,
  TextArea,
  TextInput,
} from "@/components/admin/AdminUI";

/* ------------ PROJECTS ------------ */
export function ProjectsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListAllProjects);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: () => list({ data: { password } }),
  });

  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "projects", row } }),
    onSuccess: () => {
      toast.success("Project saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-projects"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "projects", id } }),
    onSuccess: () => {
      toast.success("Project deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-projects"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []) as Record<string, unknown>[];
  const filtered = rows.filter((p) => {
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(p.title ?? "")
        .toLowerCase()
        .includes(q) ||
      String(p.category ?? "")
        .toLowerCase()
        .includes(q) ||
      String(p.slug ?? "")
        .toLowerCase()
        .includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <SectionToolbar
        title="Projects"
        subtitle="Portfolio case studies displayed on the website"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search projects..."
        filters={
          <>
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              count={rows.length}
            >
              All
            </FilterPill>
            <FilterPill
              active={statusFilter === "published"}
              onClick={() => setStatusFilter("published")}
              count={rows.filter((r) => r.status === "published").length}
            >
              Published
            </FilterPill>
            <FilterPill
              active={statusFilter === "draft"}
              onClick={() => setStatusFilter("draft")}
              count={rows.filter((r) => r.status !== "published").length}
            >
              Draft
            </FilterPill>
          </>
        }
        action={
          <PrimaryButton onClick={() => setEditing({ status: "draft", tags: [] })}>
            <Plus className="h-4 w-4" /> New project
          </PrimaryButton>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={rows.length === 0 ? "No projects yet" : "No matching projects"}
          description={
            rows.length === 0
              ? "Add your first portfolio project to showcase your agency's work."
              : "Try adjusting your search query or status filter."
          }
          action={
            rows.length === 0 ? (
              <PrimaryButton onClick={() => setEditing({ status: "draft", tags: [] })}>
                <Plus className="h-4 w-4" /> Add project
              </PrimaryButton>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((p) => {
            const tags = Array.isArray(p.tags) ? (p.tags as string[]) : [];
            return (
              <div
                key={p.id as string}
                className="group rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="h-20 w-full sm:h-16 sm:w-28 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200/60">
                    {p.thumbnail_url ? (
                      <img
                        src={p.thumbnail_url as string}
                        className="w-full h-full object-cover"
                        alt=""
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Briefcase className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {p.title as string}
                      </h3>
                      <StatusBadge status={String(p.status ?? "draft")} />
                      {p.category ? (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {p.category as string}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-[11px] text-slate-400">
                        /projects/{p.slug as string}
                      </span>
                      {tags.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-blue-50/80 px-1.5 py-0.5 text-[10px] font-medium text-blue-700"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    {p.live_link ? (
                      <a
                        href={p.live_link as string}
                        target="_blank"
                        rel="noreferrer"
                        title="Open live project"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                    <IconBtn onClick={() => setEditing(p)} title="Edit project">
                      <Pencil className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => setDeletingId(p.id as string)}
                      title="Delete project"
                      variant="danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal
          title={editing.id ? "Edit project" : "New project"}
          subtitle="Configure case study details, media, and visibility"
          onClose={() => setEditing(null)}
        >
          <ProjectForm
            initial={editing}
            onSubmit={(row) => save.mutate(row)}
            saving={save.isPending}
            password={password}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete project?"
        description="This portfolio project will be permanently removed from your site."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}

function ProjectForm({
  initial,
  onSubmit,
  saving,
  password,
}: {
  initial: Record<string, unknown>;
  onSubmit: (r: Record<string, unknown>) => void;
  saving: boolean;
  password: string;
}) {
  const [f, setF] = useState({
    id: (initial.id as string) || undefined,
    title: (initial.title as string) || "",
    slug: (initial.slug as string) || "",
    category: (initial.category as string) || "",
    live_link: (initial.live_link as string) || "",
    tags: ((initial.tags as string[]) || []).join(", "),
    thumbnail_url: (initial.thumbnail_url as string) || "",
    challenge: (initial.challenge as string) || "",
    solution: (initial.solution as string) || "",
    result: (initial.result as string) || "",
    status: (initial.status as string) || "draft",
    sort_order: (initial.sort_order as number) ?? 0,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...f,
          tags: f.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          slug:
            f.slug ||
            f.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
        });
      }}
      className="space-y-4"
    >
      <FieldRow label="Title *">
        <TextInput value={f.title} onChange={(v) => setF({ ...f, title: v })} required />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Slug (URL)">
          <TextInput
            value={f.slug}
            onChange={(v) => setF({ ...f, slug: v })}
            placeholder="auto-from-title"
          />
        </FieldRow>
        <FieldRow label="Category">
          <TextInput
            value={f.category}
            onChange={(v) => setF({ ...f, category: v })}
            placeholder="Website, Branding..."
          />
        </FieldRow>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Live link">
          <TextInput
            value={f.live_link}
            onChange={(v) => setF({ ...f, live_link: v })}
            placeholder="https://..."
          />
        </FieldRow>
        <FieldRow label="Tags" hint="Comma separated">
          <TextInput
            value={f.tags}
            onChange={(v) => setF({ ...f, tags: v })}
            placeholder="React, UI/UX, SEO"
          />
        </FieldRow>
      </div>
      <FieldRow label="Thumbnail" hint="Recommended 1280×720">
        <ImageUpload
          value={f.thumbnail_url}
          onChange={(v) => setF({ ...f, thumbnail_url: v })}
          password={password}
        />
      </FieldRow>
      <FieldRow label="Challenge">
        <TextArea value={f.challenge} onChange={(v) => setF({ ...f, challenge: v })} />
      </FieldRow>
      <FieldRow label="Solution">
        <TextArea value={f.solution} onChange={(v) => setF({ ...f, solution: v })} />
      </FieldRow>
      <FieldRow label="Result">
        <TextArea value={f.result} onChange={(v) => setF({ ...f, result: v })} />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Status">
          <SelectInput value={f.status} onChange={(v) => setF({ ...f, status: v })}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </SelectInput>
        </FieldRow>
        <FieldRow label="Sort order">
          <TextInput
            type="number"
            value={String(f.sort_order)}
            onChange={(v) => setF({ ...f, sort_order: Number(v) || 0 })}
          />
        </FieldRow>
      </div>
      <SaveBtn saving={saving} label="Save project" />
    </form>
  );
}

/* ------------ SERVICES ------------ */
export function ServicesTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListAllServices);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-services"],
    queryFn: () => list({ data: { password } }),
  });

  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">("all");

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "services", row } }),
    onSuccess: () => {
      toast.success("Service saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-services"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "services", id } }),
    onSuccess: () => {
      toast.success("Service deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-services"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []) as Record<string, unknown>[];
  const filtered = rows.filter((s) => {
    const matchesStatus = statusFilter === "all" || s.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(s.title ?? "")
        .toLowerCase()
        .includes(q) ||
      String(s.pricing ?? "")
        .toLowerCase()
        .includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div>
      <SectionToolbar
        title="Services"
        subtitle="Service offerings displayed on the homepage"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search services..."
        filters={
          <>
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              count={rows.length}
            >
              All
            </FilterPill>
            <FilterPill
              active={statusFilter === "active"}
              onClick={() => setStatusFilter("active")}
              count={rows.filter((r) => r.status === "active").length}
            >
              Active
            </FilterPill>
            <FilterPill
              active={statusFilter === "hidden"}
              onClick={() => setStatusFilter("hidden")}
              count={rows.filter((r) => r.status !== "active").length}
            >
              Hidden
            </FilterPill>
          </>
        }
        action={
          <PrimaryButton onClick={() => setEditing({ status: "active" })}>
            <Plus className="h-4 w-4" /> New service
          </PrimaryButton>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={rows.length === 0 ? "No services yet" : "No matching services"}
          description="Create service packages with pricing and icons."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((s) => (
            <div
              key={s.id as string}
              className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-slate-300 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3.5">
                <div className="h-12 w-12 rounded-xl bg-slate-100 border border-slate-200/70 overflow-hidden shrink-0 flex items-center justify-center">
                  {s.thumbnail_url ? (
                    <img
                      src={s.thumbnail_url as string}
                      className="w-full h-full object-cover"
                      alt=""
                    />
                  ) : (
                    <Sparkles className="h-5 w-5 text-blue-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {s.title as string}
                    </h3>
                    <StatusBadge status={String(s.status ?? "active")} />
                  </div>
                  {s.description ? (
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {s.description as string}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2 text-xs">
                  {s.pricing ? (
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                      {s.pricing as string}
                    </span>
                  ) : (
                    <span className="text-slate-400">No pricing set</span>
                  )}
                  {s.icon ? (
                    <span className="font-mono text-[11px] text-slate-400">{s.icon as string}</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5">
                  <IconBtn onClick={() => setEditing(s)} title="Edit service">
                    <Pencil className="h-3.5 w-3.5" />
                  </IconBtn>
                  <IconBtn
                    onClick={() => setDeletingId(s.id as string)}
                    title="Delete service"
                    variant="danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconBtn>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <Modal
          title={editing.id ? "Edit service" : "New service"}
          subtitle="Manage service copy, pricing, and icon"
          onClose={() => setEditing(null)}
        >
          <ServiceForm
            initial={editing}
            onSubmit={(row) => save.mutate(row)}
            saving={save.isPending}
            password={password}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete service?"
        description="This service will be permanently removed from your homepage."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}

function ServiceForm({
  initial,
  onSubmit,
  saving,
  password,
}: {
  initial: Record<string, unknown>;
  onSubmit: (r: Record<string, unknown>) => void;
  saving: boolean;
  password: string;
}) {
  const [f, setF] = useState({
    id: (initial.id as string) || undefined,
    title: (initial.title as string) || "",
    description: (initial.description as string) || "",
    pricing: (initial.pricing as string) || "",
    icon: (initial.icon as string) || "Sparkles",
    thumbnail_url: (initial.thumbnail_url as string) || "",
    status: (initial.status as string) || "active",
    sort_order: (initial.sort_order as number) ?? 0,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(f);
      }}
      className="space-y-4"
    >
      <FieldRow label="Title *">
        <TextInput value={f.title} onChange={(v) => setF({ ...f, title: v })} required />
      </FieldRow>
      <FieldRow label="Description">
        <TextArea value={f.description} onChange={(v) => setF({ ...f, description: v })} />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Pricing">
          <TextInput
            value={f.pricing}
            onChange={(v) => setF({ ...f, pricing: v })}
            placeholder="From ₹5,000"
          />
        </FieldRow>
        <FieldRow label="Icon" hint="Lucide icon name">
          <TextInput
            value={f.icon}
            onChange={(v) => setF({ ...f, icon: v })}
            placeholder="Globe, Instagram, Video..."
          />
        </FieldRow>
      </div>
      <FieldRow label="Thumbnail">
        <ImageUpload
          value={f.thumbnail_url}
          onChange={(v) => setF({ ...f, thumbnail_url: v })}
          password={password}
        />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Status">
          <SelectInput value={f.status} onChange={(v) => setF({ ...f, status: v })}>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
          </SelectInput>
        </FieldRow>
        <FieldRow label="Sort order">
          <TextInput
            type="number"
            value={String(f.sort_order)}
            onChange={(v) => setF({ ...f, sort_order: Number(v) || 0 })}
          />
        </FieldRow>
      </div>
      <SaveBtn saving={saving} label="Save service" />
    </form>
  );
}

/* ------------ TESTIMONIALS ------------ */
export function TestimonialsTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListAllTestimonials);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-test"],
    queryFn: () => list({ data: { password } }),
  });

  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "testimonials", row } }),
    onSuccess: () => {
      toast.success("Testimonial saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-test"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "testimonials", id } }),
    onSuccess: () => {
      toast.success("Testimonial deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-test"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []) as Record<string, unknown>[];
  const filtered = rows.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      String(t.name ?? "")
        .toLowerCase()
        .includes(q) ||
      String(t.business ?? "")
        .toLowerCase()
        .includes(q) ||
      String(t.quote ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

  return (
    <div>
      <SectionToolbar
        title="Testimonials"
        subtitle="Client reviews and social proof shown on the site"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search testimonials..."
        action={
          <PrimaryButton onClick={() => setEditing({ status: "active", rating: 5 })}>
            <Plus className="h-4 w-4" /> New testimonial
          </PrimaryButton>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No testimonials found"
          description="Add client feedback and ratings to display on your landing page."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((t) => {
            const rating = Math.min(5, Math.max(1, Number(t.rating) || 5));
            const initials = String(t.name ?? "?")
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();
            return (
              <div
                key={t.id as string}
                className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-9 w-9 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {t.name as string}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {(t.business as string) || "Client"}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={String(t.status ?? "active")} />
                  </div>
                  {t.quote ? (
                    <p className="mt-3 text-xs leading-relaxed text-slate-600 line-clamp-3 flex gap-1.5">
                      <Quote className="h-3.5 w-3.5 text-slate-300 shrink-0 mt-0.5" />
                      <span>{t.quote as string}</span>
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${i < rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <IconBtn onClick={() => setEditing(t)} title="Edit testimonial">
                      <Pencil className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => setDeletingId(t.id as string)}
                      title="Delete testimonial"
                      variant="danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal
          title={editing.id ? "Edit testimonial" : "New testimonial"}
          subtitle="Client quote, business name, and star rating"
          onClose={() => setEditing(null)}
        >
          <TestimonialForm
            initial={editing}
            onSubmit={(row) => save.mutate(row)}
            saving={save.isPending}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete testimonial?"
        description="This review will be removed from the testimonials section."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}

function TestimonialForm({
  initial,
  onSubmit,
  saving,
}: {
  initial: Record<string, unknown>;
  onSubmit: (r: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const [f, setF] = useState({
    id: (initial.id as string) || undefined,
    name: (initial.name as string) || "",
    business: (initial.business as string) || "",
    quote: (initial.quote as string) || "",
    rating: (initial.rating as number) ?? 5,
    status: (initial.status as string) || "active",
    sort_order: (initial.sort_order as number) ?? 0,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(f);
      }}
      className="space-y-4"
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Name *">
          <TextInput value={f.name} onChange={(v) => setF({ ...f, name: v })} required />
        </FieldRow>
        <FieldRow label="Business">
          <TextInput value={f.business} onChange={(v) => setF({ ...f, business: v })} />
        </FieldRow>
      </div>
      <FieldRow label="Quote *">
        <TextArea value={f.quote} onChange={(v) => setF({ ...f, quote: v })} rows={4} />
      </FieldRow>
      <div className="grid sm:grid-cols-3 gap-4">
        <FieldRow label="Rating (1–5)">
          <TextInput
            type="number"
            value={String(f.rating)}
            onChange={(v) => setF({ ...f, rating: Math.min(5, Math.max(1, Number(v) || 5)) })}
          />
        </FieldRow>
        <FieldRow label="Status">
          <SelectInput value={f.status} onChange={(v) => setF({ ...f, status: v })}>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
          </SelectInput>
        </FieldRow>
        <FieldRow label="Sort order">
          <TextInput
            type="number"
            value={String(f.sort_order)}
            onChange={(v) => setF({ ...f, sort_order: Number(v) || 0 })}
          />
        </FieldRow>
      </div>
      <SaveBtn saving={saving} label="Save testimonial" />
    </form>
  );
}

/* ------------ CLIENT LOGOS ------------ */
export function ClientLogosTab({ password }: { password: string }) {
  const qc = useQueryClient();
  const list = useServerFn(adminListAllClientLogos);
  const upsert = useServerFn(adminUpsert);
  const del = useServerFn(adminDelete);
  const { data } = useQuery({
    queryKey: ["admin-logos"],
    queryFn: () => list({ data: { password } }),
  });

  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const save = useMutation({
    mutationFn: (row: Record<string, unknown>) =>
      upsert({ data: { password, table: "client_logos", row } }),
    onSuccess: () => {
      toast.success("Logo saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-logos"] });
      qc.invalidateQueries({ queryKey: ["client-logos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reorder = useMutation({
    mutationFn: async (nextOrder: Record<string, unknown>[]) => {
      await Promise.all(
        nextOrder.map((row, idx) =>
          upsert({
            data: {
              password,
              table: "client_logos",
              row: {
                id: row.id,
                name: row.name,
                logo_url: row.logo_url,
                link: row.link ?? null,
                status: row.status ?? "active",
                sort_order: idx,
              },
            },
          }),
        ),
      );
    },
    onSuccess: () => {
      toast.success("Logo order updated");
      qc.invalidateQueries({ queryKey: ["admin-logos"] });
      qc.invalidateQueries({ queryKey: ["client-logos"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to reorder logos"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => del({ data: { password, table: "client_logos", id } }),
    onSuccess: () => {
      toast.success("Logo deleted");
      setDeletingId(null);
      qc.invalidateQueries({ queryKey: ["admin-logos"] });
      qc.invalidateQueries({ queryKey: ["client-logos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = [...((data ?? []) as Record<string, unknown>[])].sort(
    (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0),
  );
  const isFiltering = search.trim().length > 0;
  const filtered = rows.filter((l) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      String(l.name ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

  function moveLogo(fromIdx: number, toIdx: number) {
    if (isFiltering || reorder.isPending) return;
    if (toIdx < 0 || toIdx >= rows.length || fromIdx === toIdx) return;
    const next = [...rows];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    qc.setQueryData(
      ["admin-logos"],
      next.map((item, idx) => ({ ...item, sort_order: idx })),
    );
    reorder.mutate(next);
  }

  return (
    <div>
      <SectionToolbar
        title="Client Logos"
        subtitle="Drag cards or use arrows to reorder logos in the homepage marquee"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search brands..."
        action={
          <PrimaryButton onClick={() => setEditing({ status: "active", sort_order: rows.length })}>
            <Plus className="h-4 w-4" /> New logo
          </PrimaryButton>
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No client logos yet"
          description="Upload transparent PNG or SVG logos for the homepage marquee."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l, idx) => {
            const isDragging = dragIndex === idx;
            const isDragTarget = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;
            return (
              <div
                key={l.id as string}
                draggable={!isFiltering && !reorder.isPending}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  if (isFiltering) return;
                  e.preventDefault();
                  if (dragOverIndex !== idx) setDragOverIndex(idx);
                }}
                onDragLeave={() => {
                  if (dragOverIndex === idx) setDragOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== idx) {
                    moveLogo(dragIndex, idx);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`rounded-xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col gap-3 transition ${
                  isDragging
                    ? "opacity-50 border-[#005E46]"
                    : isDragTarget
                      ? "border-[#005E46] ring-2 ring-[#005E46]/20"
                      : "border-slate-200/80"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    {!isFiltering && (
                      <GripVertical
                        className="h-3.5 w-3.5 text-slate-400 cursor-grab active:cursor-grabbing"
                        aria-hidden="true"
                      />
                    )}
                    <span className="rounded bg-[#EEF8FF] px-1.5 py-0.5 font-mono text-[#005E46]">
                      #{idx + 1}
                    </span>
                  </div>
                  {!isFiltering && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || reorder.isPending}
                        onClick={() => moveLogo(idx, idx - 1)}
                        title="Move earlier"
                        className="h-6 w-6 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-35 flex items-center justify-center transition"
                      >
                        <ArrowLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filtered.length - 1 || reorder.isPending}
                        onClick={() => moveLogo(idx, idx + 1)}
                        title="Move later"
                        className="h-6 w-6 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-35 flex items-center justify-center transition"
                      >
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="h-24 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center p-4 overflow-hidden">
                  {l.logo_url ? (
                    <img
                      src={l.logo_url as string}
                      alt={l.name as string}
                      className="max-h-full max-w-full object-contain pointer-events-none"
                    />
                  ) : (
                    <Building2 className="h-7 w-7 text-slate-300" />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {l.name as string}
                    </div>
                    {l.link ? (
                      <a
                        href={l.link as string}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-600 hover:underline truncate block"
                      >
                        {l.link as string}
                      </a>
                    ) : (
                      <div className="mt-1">
                        <StatusBadge status={String(l.status ?? "active")} />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <IconBtn onClick={() => setEditing(l)} title="Edit logo">
                      <Pencil className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => setDeletingId(l.id as string)}
                      title="Delete logo"
                      variant="danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal
          title={editing.id ? "Edit logo" : "New logo"}
          subtitle="Brand name, transparent logo image, and optional link"
          onClose={() => setEditing(null)}
        >
          <ClientLogoForm
            initial={editing}
            onSubmit={(row) => save.mutate(row)}
            saving={save.isPending}
            password={password}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deletingId}
        title="Delete client logo?"
        description="This logo will be removed from the client marquee."
        busy={remove.isPending}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => deletingId && remove.mutate(deletingId)}
      />
    </div>
  );
}

function ClientLogoForm({
  initial,
  onSubmit,
  saving,
  password,
}: {
  initial: Record<string, unknown>;
  onSubmit: (r: Record<string, unknown>) => void;
  saving: boolean;
  password: string;
}) {
  const [f, setF] = useState({
    id: (initial.id as string) || undefined,
    name: (initial.name as string) || "",
    logo_url: (initial.logo_url as string) || "",
    link: (initial.link as string) || "",
    status: (initial.status as string) || "active",
    sort_order: (initial.sort_order as number) ?? 0,
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(f);
      }}
      className="space-y-4"
    >
      <FieldRow label="Brand name *">
        <TextInput value={f.name} onChange={(v) => setF({ ...f, name: v })} required />
      </FieldRow>
      <FieldRow label="Logo image" hint="Transparent PNG works best">
        <ImageUpload
          value={f.logo_url}
          onChange={(v) => setF({ ...f, logo_url: v })}
          password={password}
        />
      </FieldRow>
      <FieldRow label="Website link" hint="Optional">
        <TextInput
          value={f.link}
          onChange={(v) => setF({ ...f, link: v })}
          placeholder="https://..."
        />
      </FieldRow>
      <div className="grid sm:grid-cols-2 gap-4">
        <FieldRow label="Status">
          <SelectInput value={f.status} onChange={(v) => setF({ ...f, status: v })}>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
          </SelectInput>
        </FieldRow>
        <FieldRow label="Sort order">
          <TextInput
            type="number"
            value={String(f.sort_order)}
            onChange={(v) => setF({ ...f, sort_order: Number(v) || 0 })}
          />
        </FieldRow>
      </div>
      <SaveBtn saving={saving} label="Save logo" />
    </form>
  );
}
