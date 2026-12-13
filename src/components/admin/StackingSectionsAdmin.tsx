import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Monitor,
  Plus,
  Rocket,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
} from "lucide-react";
import { adminUploadFile } from "@/lib/admin.functions";
import {
  adminGetStackingSections,
  adminPublishStackingSections,
  adminSaveStackingDraft,
  CLAY_PALETTE_SWATCHES,
  DEFAULT_STACKING_SECTIONS,
  type StackingFeatureSection,
  type StackingIntegrationLogo,
} from "@/lib/stacking-sections.functions";
import { StackingFeatureCardsView } from "@/components/site/StackingFeatureSections";
import {
  ConfirmDialog,
  FieldRow,
  PrimaryButton,
  SelectInput,
  TextArea,
  TextInput,
} from "./AdminUI";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function createEmptyCard(order: number): StackingFeatureSection {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    category: "NEW FEATURE",
    heading: "Build modern digital experiences that convert.",
    highlighted_heading: "that convert.",
    description:
      "Describe what this capability delivers for your clients and why it sets Dev Creative Works apart.",
    image_url: "",
    integration_logos: [],
    achievement: "",
    achievement_description: "",
    primary_button_text: "Start a Project",
    primary_button_url: "#contact",
    secondary_button_text: "Explore Our Work",
    secondary_button_url: "#work",
    background_color: "#EEF8FF",
    accent_color: "#4058F5",
    text_color: "#071B36",
    image_position: "right",
    display_order: order,
    is_visible: true,
    created_at: now,
    updated_at: now,
  };
}

export function StackingSectionsAdmin({ password }: { password: string }) {
  const qc = useQueryClient();
  const getSections = useServerFn(adminGetStackingSections);
  const saveDraftFn = useServerFn(adminSaveStackingDraft);
  const publishFn = useServerFn(adminPublishStackingSections);
  const uploadFile = useServerFn(adminUploadFile);

  const { data: store, isLoading } = useQuery({
    queryKey: ["admin-stacking-sections"],
    queryFn: () => getSections({ data: { password } }),
  });

  const [sections, setSections] = useState<StackingFeatureSection[]>(DEFAULT_STACKING_SECTIONS);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_STACKING_SECTIONS[0].id);
  const [viewMode, setViewMode] = useState<"editor" | "preview">("editor");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StackingFeatureSection | null>(null);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingLogoIdx, setUploadingLogoIdx] = useState<number | null>(null);

  const mainImgInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (store?.draft) {
      setSections(store.draft);
      setSelectedId((prev) =>
        store.draft.some((s) => s.id === prev) ? prev : store.draft[0]?.id || "",
      );
    }
  }, [store]);

  const selected = useMemo(
    () => sections.find((s) => s.id === selectedId) ?? sections[0] ?? null,
    [sections, selectedId],
  );

  const hasUnsavedDraft = useMemo(() => {
    if (!store) return false;
    return JSON.stringify(sections) !== JSON.stringify(store.draft);
  }, [sections, store]);

  const hasUnpublishedChanges = useMemo(() => {
    if (!store) return false;
    return JSON.stringify(sections) !== JSON.stringify(store.published);
  }, [sections, store]);

  const saveDraftMutation = useMutation({
    mutationFn: () => saveDraftFn({ data: { password, sections } }),
    onSuccess: (nextStore) => {
      qc.setQueryData(["admin-stacking-sections"], nextStore);
      setSections(nextStore.draft);
      toast.success("Draft saved! Click Publish when ready to go live.");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to save draft"),
  });

  const publishMutation = useMutation({
    mutationFn: () => publishFn({ data: { password, sections } }),
    onSuccess: (nextStore) => {
      qc.setQueryData(["admin-stacking-sections"], nextStore);
      qc.invalidateQueries({ queryKey: ["homepage-stacking-sections"] });
      setSections(nextStore.published);
      toast.success("Stacking feature sections published to homepage!");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to publish"),
  });

  function updateCard(id: string, patch: Partial<StackingFeatureSection>) {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch, updated_at: new Date().toISOString() } : s)),
    );
  }

  function reorderList(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= sections.length || to >= sections.length) {
      return;
    }
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next.map((item, idx) => ({ ...item, display_order: idx }));
    });
  }

  function addCard() {
    const next = createEmptyCard(sections.length);
    setSections((prev) => [...prev, next]);
    setSelectedId(next.id);
    setViewMode("editor");
  }

  function duplicateCard(card: StackingFeatureSection) {
    const now = new Date().toISOString();
    const copy: StackingFeatureSection = {
      ...card,
      id: crypto.randomUUID(),
      heading: `${card.heading} (Copy)`,
      created_at: now,
      updated_at: now,
    };
    const idx = sections.findIndex((s) => s.id === card.id);
    setSections((prev) => {
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next.map((item, i) => ({ ...item, display_order: i }));
    });
    setSelectedId(copy.id);
    toast.success("Card duplicated");
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    setSections((prev) => {
      const filtered = prev
        .filter((s) => s.id !== deleteTarget.id)
        .map((item, i) => ({ ...item, display_order: i }));
      if (selectedId === deleteTarget.id) {
        setSelectedId(filtered[0]?.id || "");
      }
      return filtered;
    });
    setDeleteTarget(null);
    toast.success("Card removed (click Save Changes or Publish to persist)");
  }

  async function handleUploadMainImage(file: File | undefined) {
    if (!file || !selected) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    setUploadingMain(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await uploadFile({
        data: {
          password,
          filename: file.name,
          contentType: file.type,
          dataBase64,
        },
      });
      updateCard(selected.id, { image_url: res.url });
      toast.success("Feature image uploaded");
    } catch (e) {
      toast.error((e as Error).message || "Image upload failed");
    } finally {
      setUploadingMain(false);
      if (mainImgInputRef.current) mainImgInputRef.current.value = "";
    }
  }

  async function handleUploadLogo(logoIndex: number, file: File | undefined) {
    if (!file || !selected) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    setUploadingLogoIdx(logoIndex);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await uploadFile({
        data: {
          password,
          filename: file.name,
          contentType: file.type,
          dataBase64,
        },
      });
      const nextLogos = selected.integration_logos.map((l, idx) =>
        idx === logoIndex ? { ...l, logo_url: res.url } : l,
      );
      updateCard(selected.id, { integration_logos: nextLogos });
      toast.success("Integration logo uploaded");
    } catch (e) {
      toast.error((e as Error).message || "Logo upload failed");
    } finally {
      setUploadingLogoIdx(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-slate-500 gap-2">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading stacking sections...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-semibold text-slate-900">
              Homepage · Stacking Feature Sections
            </h1>
            {hasUnsavedDraft && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Unsaved edits
              </span>
            )}
            {!hasUnsavedDraft && hasUnpublishedChanges && (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                Unpublished draft
              </span>
            )}
            {!hasUnsavedDraft && !hasUnpublishedChanges && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <CheckCircle2 className="h-3 w-3" /> Published
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Drag cards to reorder the scroll sequence, customize Clay colors &amp; visuals, preview
            responsively, then publish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("editor")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                viewMode === "editor"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                viewMode === "preview"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Eye className="h-3.5 w-3.5" /> Live Scroll Preview
            </button>
          </div>

          <PrimaryButton size="sm" onClick={addCard}>
            <Plus className="h-3.5 w-3.5" /> Add Card
          </PrimaryButton>

          <button
            type="button"
            disabled={saveDraftMutation.isPending}
            onClick={() => saveDraftMutation.mutate()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition"
          >
            {saveDraftMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Changes
          </button>

          <button
            type="button"
            disabled={publishMutation.isPending}
            onClick={() => publishMutation.mutate()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#005E46] px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-[#03563E] disabled:opacity-50 transition"
          >
            {publishMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Rocket className="h-3.5 w-3.5" />
            )}
            Publish
          </button>
        </div>
      </div>

      {viewMode === "preview" ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 bg-slate-50/70">
            <div className="text-xs font-medium text-slate-600">
              Interactive Scroll Preview ({sections.filter((s) => s.is_visible).length} visible
              cards) — Scroll inside the frame below to test sticky overlap
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(
                [
                  { id: "desktop", label: "Desktop", icon: Monitor },
                  { id: "tablet", label: "Tablet", icon: Tablet },
                  { id: "mobile", label: "Mobile", icon: Smartphone },
                ] as const
              ).map((d) => {
                const Icon = d.icon;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setPreviewDevice(d.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      previewDevice === d.id
                        ? "bg-slate-900 text-white"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-100 p-3 sm:p-6 flex justify-center">
            <div
              className="h-[660px] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-inner transition-all duration-300"
              style={{
                width:
                  previewDevice === "mobile"
                    ? "390px"
                    : previewDevice === "tablet"
                      ? "768px"
                      : "100%",
                maxWidth: "100%",
              }}
            >
              <StackingFeatureCardsView
                sections={sections}
                previewDevice={previewDevice}
                stickyTopBase={16}
              />
              <div className="h-32 bg-slate-50 border-t border-slate-100 flex items-center justify-center text-xs text-slate-400">
                End of stack · Releases naturally into next homepage section
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Ordered Cards List (Drag & Drop) */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Card Order ({sections.length})
              </span>
              <span className="text-[11px] text-slate-400">Drag to reorder</span>
            </div>

            {sections.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Layers className="h-6 w-6 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">No feature cards yet.</p>
                <PrimaryButton size="sm" onClick={addCard}>
                  <Plus className="h-3.5 w-3.5" /> Create First Card
                </PrimaryButton>
              </div>
            ) : (
              <div className="space-y-2">
                {sections.map((card, idx) => {
                  const isActive = selected?.id === card.id;
                  return (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null) reorderList(dragIdx, idx);
                        setDragIdx(null);
                      }}
                      onClick={() => setSelectedId(card.id)}
                      className={`group rounded-xl border p-2.5 cursor-pointer transition ${
                        isActive
                          ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/15"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className="mt-1 text-slate-300 group-hover:text-slate-500 cursor-grab shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <div
                          className="mt-1 h-4 w-4 rounded-md border border-black/10 shrink-0"
                          style={{ backgroundColor: card.background_color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              #{idx + 1} · {card.category || "Feature"}
                            </span>
                            {!card.is_visible && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                                Hidden
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-slate-900 line-clamp-2 mt-0.5">
                            {card.heading || "Untitled section"}
                          </div>

                          <div
                            className="mt-2 flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => reorderList(idx, idx - 1)}
                              disabled={idx === 0}
                              title="Move up"
                              className="h-6 w-6 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-900 disabled:opacity-30 flex items-center justify-center"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderList(idx, idx + 1)}
                              disabled={idx === sections.length - 1}
                              title="Move down"
                              className="h-6 w-6 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-900 disabled:opacity-30 flex items-center justify-center"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateCard(card.id, { is_visible: !card.is_visible })}
                              title={card.is_visible ? "Hide card" : "Show card"}
                              className="h-6 w-6 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center"
                            >
                              {card.is_visible ? (
                                <Eye className="h-3 w-3" />
                              ) : (
                                <EyeOff className="h-3 w-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateCard(card)}
                              title="Duplicate card"
                              className="h-6 w-6 rounded border border-slate-200 bg-white text-slate-500 hover:text-slate-900 flex items-center justify-center"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(card)}
                              title="Delete card"
                              className="ml-auto h-6 w-6 rounded border border-slate-200 bg-white text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 flex items-center justify-center"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Selected Card Form Editor */}
          {selected && (
            <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Editing Card #{sections.findIndex((s) => s.id === selected.id) + 1}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Changes update the live preview immediately; click Publish to make them live.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected.is_visible}
                    onChange={(e) => updateCard(selected.id, { is_visible: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Visible on Homepage
                </label>
              </div>

              {/* Copy Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="Category / Badge">
                  <TextInput
                    value={selected.category}
                    onChange={(v) => updateCard(selected.id, { category: v })}
                    placeholder="WEB ARCHITECTURE"
                  />
                </FieldRow>
                <FieldRow label="Image Position" hint="Desktop layout">
                  <SelectInput
                    value={selected.image_position}
                    onChange={(v) =>
                      updateCard(selected.id, {
                        image_position: v === "left" ? "left" : "right",
                      })
                    }
                  >
                    <option value="right">Right Side (Default)</option>
                    <option value="left">Left Side</option>
                  </SelectInput>
                </FieldRow>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="Main Heading">
                  <TextInput
                    value={selected.heading}
                    onChange={(v) => updateCard(selected.id, { heading: v })}
                    placeholder="High-converting websites engineered for speed."
                  />
                </FieldRow>
                <FieldRow
                  label="Highlighted Heading Text"
                  hint="Exact words to highlight in accent color"
                >
                  <TextInput
                    value={selected.highlighted_heading}
                    onChange={(v) => updateCard(selected.id, { highlighted_heading: v })}
                    placeholder="engineered for speed."
                  />
                </FieldRow>
              </div>

              <FieldRow label="Description">
                <TextArea
                  rows={3}
                  value={selected.description}
                  onChange={(v) => updateCard(selected.id, { description: v })}
                  placeholder="Describe this feature or capability..."
                />
              </FieldRow>

              {/* Feature Image Upload */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Feature Image / 3D Illustration
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      ref={mainImgInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleUploadMainImage(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      disabled={uploadingMain}
                      onClick={() => mainImgInputRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      {uploadingMain ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {selected.image_url ? "Replace Image" : "Upload Image"}
                    </button>
                    {selected.image_url && (
                      <button
                        type="button"
                        onClick={() => updateCard(selected.id, { image_url: "" })}
                        className="inline-flex h-8 items-center rounded-lg border border-red-200 bg-white px-2.5 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-8">
                    <TextInput
                      value={selected.image_url}
                      onChange={(v) => updateCard(selected.id, { image_url: v })}
                      placeholder="https://... or upload an image above"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    {selected.image_url ? (
                      <img
                        src={selected.image_url}
                        alt="Preview"
                        className="h-20 w-full rounded-lg border border-slate-200 object-cover bg-white"
                      />
                    ) : (
                      <div className="h-20 w-full rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center gap-1.5 text-xs text-slate-400">
                        <ImageIcon className="h-4 w-4" /> Uses visual card
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Colors */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                <div className="text-xs font-semibold text-slate-800">
                  Card Colors (Clay Palette Swatches &amp; Custom Pickers)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(
                    [
                      { key: "background_color", label: "Background Color" },
                      { key: "accent_color", label: "Accent Color" },
                      { key: "text_color", label: "Text Color" },
                    ] as const
                  ).map((c) => (
                    <div key={c.key} className="space-y-1.5">
                      <label className="text-[11px] font-medium text-slate-600">{c.label}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={selected[c.key]}
                          onChange={(e) => updateCard(selected.id, { [c.key]: e.target.value })}
                          className="h-9 w-11 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                        />
                        <TextInput
                          value={selected[c.key]}
                          onChange={(v) => updateCard(selected.id, { [c.key]: v })}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-slate-500 mr-1">Quick Swatches:</span>
                  {CLAY_PALETTE_SWATCHES.map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      title={`Set background to ${sw.label} (${sw.value})`}
                      onClick={() => updateCard(selected.id, { background_color: sw.value })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-400"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ backgroundColor: sw.value }}
                      />
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Achievement & CTAs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="Achievement / Statistic (Optional)">
                  <TextInput
                    value={selected.achievement}
                    onChange={(v) => updateCard(selected.id, { achievement: v })}
                    placeholder="3.2x"
                  />
                </FieldRow>
                <FieldRow label="Achievement Description">
                  <TextInput
                    value={selected.achievement_description}
                    onChange={(v) => updateCard(selected.id, { achievement_description: v })}
                    placeholder="Lift in conversion rate"
                  />
                </FieldRow>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldRow label="Primary Button Text">
                  <TextInput
                    value={selected.primary_button_text}
                    onChange={(v) => updateCard(selected.id, { primary_button_text: v })}
                    placeholder="Start a Project"
                  />
                </FieldRow>
                <FieldRow label="Primary Button URL">
                  <TextInput
                    value={selected.primary_button_url}
                    onChange={(v) => updateCard(selected.id, { primary_button_url: v })}
                    placeholder="#contact"
                  />
                </FieldRow>
                <FieldRow label="Secondary Button Text (Optional)">
                  <TextInput
                    value={selected.secondary_button_text}
                    onChange={(v) => updateCard(selected.id, { secondary_button_text: v })}
                    placeholder="Explore Our Work"
                  />
                </FieldRow>
                <FieldRow label="Secondary Button URL">
                  <TextInput
                    value={selected.secondary_button_url}
                    onChange={(v) => updateCard(selected.id, { secondary_button_url: v })}
                    placeholder="#work"
                  />
                </FieldRow>
              </div>

              {/* Integration Logos */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Optional Technology / Integration Logos
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCard(selected.id, {
                        integration_logos: [
                          ...selected.integration_logos,
                          { name: "", logo_url: "" } as StackingIntegrationLogo,
                        ],
                      })
                    }
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3 w-3" /> Add Logo
                  </button>
                </div>

                {selected.integration_logos.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No integration logos added for this card.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selected.integration_logos.map((logo, lIdx) => (
                      <div
                        key={lIdx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <div className="sm:col-span-4">
                          <TextInput
                            value={logo.name}
                            onChange={(v) => {
                              const next = selected.integration_logos.map((item, i) =>
                                i === lIdx ? { ...item, name: v } : item,
                              );
                              updateCard(selected.id, { integration_logos: next });
                            }}
                            placeholder="Logo name (e.g. Stripe)"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <TextInput
                            value={logo.logo_url}
                            onChange={(v) => {
                              const next = selected.integration_logos.map((item, i) =>
                                i === lIdx ? { ...item, logo_url: v } : item,
                              );
                              updateCard(selected.id, { integration_logos: next });
                            }}
                            placeholder="https://... logo URL"
                          />
                        </div>
                        <div className="sm:col-span-3 flex items-center gap-1.5">
                          <label className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            {uploadingLogoIdx === lIdx ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Upload className="h-3 w-3" />
                            )}
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => void handleUploadLogo(lIdx, e.target.files?.[0])}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateCard(selected.id, {
                                integration_logos: selected.integration_logos.filter(
                                  (_, i) => i !== lIdx,
                                ),
                              })
                            }
                            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 flex items-center justify-center"
                            title="Remove logo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Feature Card"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.heading || deleteTarget.category}" from the stacking sections?`
            : ""
        }
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
