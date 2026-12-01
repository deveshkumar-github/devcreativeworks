import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Loader2, PauseCircle, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import {
  adminDeleteDiscountCode,
  adminListDiscountCodes,
  adminSaveDiscountCode,
  adminToggleDiscountCode,
  type DiscountCode,
  type DiscountType,
} from "@/lib/discount.functions";
import {
  CopyBtn,
  FieldRow,
  IconBtn,
  PrimaryButton,
  SelectInput,
  TextInput,
} from "@/components/admin/AdminUI";

export function DiscountCodesManager({ password }: { password: string }) {
  const qc = useQueryClient();
  const listFn = useServerFn(adminListDiscountCodes);
  const saveFn = useServerFn(adminSaveDiscountCode);
  const toggleFn = useServerFn(adminToggleDiscountCode);
  const deleteFn = useServerFn(adminDeleteDiscountCode);

  const { data: codes = [], isLoading } = useQuery({
    queryKey: ["admin-discount-codes"],
    queryFn: () => listFn({ data: { password } }),
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [type, setType] = useState<DiscountType>("percent");
  const [value, setValue] = useState("10");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  function resetForm() {
    setEditingId(null);
    setCode("");
    setType("percent");
    setValue("10");
    setMaxDiscount("");
    setMinAmount("");
    setExpiresAt("");
    setDescription("");
    setIsActive(true);
  }

  function startEdit(item: DiscountCode) {
    setEditingId(item.id);
    setCode(item.code);
    setType(item.type);
    setValue(String(item.value));
    setMaxDiscount(item.max_discount ? String(item.max_discount) : "");
    setMinAmount(item.min_amount ? String(item.min_amount) : "");
    setExpiresAt(item.expires_at ? item.expires_at.slice(0, 10) : "");
    setDescription(item.description || "");
    setIsActive(item.is_active);
  }

  function syncCaches(nextList: DiscountCode[]) {
    qc.setQueryData(["admin-discount-codes"], nextList);
    qc.invalidateQueries({ queryKey: ["admin-discount-codes"] });
    qc.invalidateQueries({ queryKey: ["discount-availability"] });
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          password,
          item: {
            id: editingId || undefined,
            code: code.trim().toUpperCase(),
            type,
            value: Number(value) || 0,
            max_discount: maxDiscount ? Number(maxDiscount) : null,
            min_amount: minAmount ? Number(minAmount) : null,
            expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
            description: description.trim(),
            is_active: isActive,
          },
        },
      }),
    onSuccess: (nextList) => {
      syncCaches(nextList);
      toast.success(editingId ? "Discount code updated" : "Discount code created");
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleMutation = useMutation({
    mutationFn: (vars: { id: string; is_active: boolean }) =>
      toggleFn({ data: { password, id: vars.id, is_active: vars.is_active } }),
    onSuccess: (nextList) => {
      syncCaches(nextList);
      toast.success("Discount code status updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { password, id } }),
    onSuccess: (nextList) => {
      syncCaches(nextList);
      toast.success("Discount code removed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      {/* Create / Edit Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="rounded-xl border border-blue-200/80 bg-blue-50/35 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Tag className="h-4 w-4 text-blue-600" />
            {editingId ? "Edit Discount Code" : "Create New Discount Code"}
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <FieldRow label="Code *">
            <TextInput
              value={code}
              onChange={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
              placeholder="WELCOME10"
              required
            />
          </FieldRow>
          <FieldRow label="Discount Type">
            <SelectInput value={type} onChange={(v) => setType(v as DiscountType)}>
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Flat Amount (₹)</option>
            </SelectInput>
          </FieldRow>
          <FieldRow label={type === "percent" ? "Percent Off (%) *" : "Flat Off (₹) *"}>
            <TextInput
              type="number"
              value={value}
              onChange={setValue}
              placeholder={type === "percent" ? "10" : "500"}
              required
            />
          </FieldRow>
          <FieldRow label="Max Cap (₹)" hint="Optional">
            <TextInput
              type="number"
              value={maxDiscount}
              onChange={setMaxDiscount}
              placeholder="e.g. 2000"
            />
          </FieldRow>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 items-end">
          <FieldRow label="Min Payment (₹)" hint="Optional">
            <TextInput
              type="number"
              value={minAmount}
              onChange={setMinAmount}
              placeholder="e.g. 1000"
            />
          </FieldRow>
          <FieldRow label="Expiry Date" hint="Optional">
            <TextInput type="date" value={expiresAt} onChange={setExpiresAt} />
          </FieldRow>
          <FieldRow label="Note / Label" hint="Shown when applied">
            <TextInput
              value={description}
              onChange={setDescription}
              placeholder="Launch partner discount"
            />
          </FieldRow>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-blue-600 rounded h-4 w-4"
            />
            Active (available in Client Portal Payments)
          </label>
          <PrimaryButton type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingId ? "Update Code" : "Create Code"}
          </PrimaryButton>
        </div>
      </form>

      {/* Existing Discount Codes */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span>Existing Discount Codes ({codes.length})</span>
          <span className="text-slate-500 font-normal">
            Client Portal displays the promo box whenever at least 1 active code exists.
          </span>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">Loading discount codes...</div>
        ) : codes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-8 text-center text-xs text-slate-500">
            No discount codes created yet. Create one above to enable promo discounts in Payments.
          </div>
        ) : (
          <div className="space-y-2">
            {codes.map((item) => {
              const isExpired =
                item.expires_at && !Number.isNaN(new Date(item.expires_at).getTime())
                  ? new Date(item.expires_at).getTime() < Date.now()
                  : false;
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.is_active && !isExpired
                      ? "border-emerald-200 bg-emerald-50/25"
                      : "border-slate-200 bg-slate-50/60"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-white border border-slate-200 px-2.5 py-0.5 text-xs font-mono font-bold text-slate-900">
                        {item.code}
                      </span>
                      <span className="text-xs font-semibold text-blue-700">
                        {item.type === "percent"
                          ? `${item.value}% OFF`
                          : `₹${Number(item.value).toLocaleString("en-IN")} OFF`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          item.is_active && !isExpired
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {isExpired ? "Expired" : item.is_active ? "Active" : "Paused"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                      {item.description && <span>{item.description}</span>}
                      {item.min_amount ? (
                        <span>Min: ₹{Number(item.min_amount).toLocaleString("en-IN")}</span>
                      ) : null}
                      {item.max_discount ? (
                        <span>Max off: ₹{Number(item.max_discount).toLocaleString("en-IN")}</span>
                      ) : null}
                      {item.expires_at && (
                        <span>
                          Expires: {new Date(item.expires_at).toLocaleDateString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <CopyBtn text={item.code} />
                    <button
                      type="button"
                      disabled={toggleMutation.isPending}
                      onClick={() =>
                        toggleMutation.mutate({ id: item.id, is_active: !item.is_active })
                      }
                      className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
                        item.is_active
                          ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {item.is_active ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Activate
                        </>
                      )}
                    </button>
                    <IconBtn onClick={() => startEdit(item)} title="Edit code">
                      <Pencil className="h-3.5 w-3.5" />
                    </IconBtn>
                    <IconBtn
                      onClick={() => deleteMutation.mutate(item.id)}
                      title="Delete code"
                      variant="danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconBtn>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
