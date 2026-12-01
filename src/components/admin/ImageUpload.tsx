import { useRef, useState } from "react";
import { Upload, Loader2, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { uploadImageToCloudinary } from "@/lib/cloudinary";

export function ImageUpload({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
  password?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WebP, SVG)");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    setBusy(true);
    try {
      const res = await uploadImageToCloudinary(file);
      onChange(res.url);
      toast.success("Image uploaded to Cloudinary");
    } catch (e) {
      toast.error((e as Error).message || "Cloudinary upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 group">
          <img src={value} alt="" className="w-full aspect-video object-cover" />
          <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/25 transition-colors" />
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="h-8 rounded-lg bg-white/95 px-2.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-white transition"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange("")}
              className="h-8 w-8 rounded-lg bg-white/95 text-slate-700 flex items-center justify-center shadow-sm hover:bg-white hover:text-red-600 transition"
              title="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          disabled={busy}
          className={`w-full aspect-video rounded-xl border border-dashed transition-colors flex flex-col items-center justify-center gap-2 ${
            dragging
              ? "border-blue-500 bg-blue-50/60 text-blue-600"
              : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/30 text-slate-500"
          }`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 shadow-2xs">
            {busy ? (
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            ) : (
              <Upload className="w-5 h-5 text-slate-600" />
            )}
          </div>
          <div className="text-center">
            <p className="text-xs font-medium text-slate-700">
              {busy ? "Uploading to Cloudinary..." : "Click or drag & drop to upload"}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              PNG, JPG, WebP, SVG up to 10MB · Cloudinary CDN
            </p>
          </div>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
      <div className="relative">
        <ImageIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL..."
          className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
        />
      </div>
    </div>
  );
}
