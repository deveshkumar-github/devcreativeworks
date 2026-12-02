import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  Loader2,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import logoAsset from "@/assets/dev-logo.png.asset.json";
import { submitComingSoonEnquiry, type SiteSettings } from "@/lib/site-settings.functions";

const CAPABILITIES = [
  { icon: Globe, label: "Custom Websites", tone: "bg-blue-50 text-[#1565d8] border-blue-100" },
  {
    icon: Sparkles,
    label: "Brand Identity",
    tone: "bg-orange-50 text-orange-600 border-orange-100",
  },
  {
    icon: Layers,
    label: "UI/UX & Web Apps",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  { icon: Wrench, label: "AI & Automation", tone: "bg-sky-50 text-sky-700 border-sky-100" },
];

export function ComingSoonView({ settings }: { settings: SiteSettings }) {
  const submitEnquiry = useServerFn(submitComingSoonEnquiry);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleNotifySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !contact.trim()) return;
    setSubmitting(true);
    try {
      await submitEnquiry({ data: { name: name.trim(), contact: contact.trim() } });
      setSubmitted(true);
      setName("");
      setContact("");
      toast.success("Thanks! Our team will reach out shortly.");
    } catch (err) {
      toast.error((err as Error).message || "Could not submit right now. Please WhatsApp us.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="portal-shell min-h-screen bg-[#F7FAFF] bg-grid text-slate-900 flex flex-col justify-between px-4 py-6 sm:px-6 sm:py-10">
      {/* Top Bar */}
      <header className="mx-auto w-full max-w-5xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl border border-blue-100 bg-white p-1.5 shadow-2xs flex items-center justify-center shrink-0">
            <img
              src={settings.logoUrl || logoAsset.url}
              alt="Dev Creative Works"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 leading-tight">Dev Creative Works</div>
            <div className="text-[11px] font-medium text-slate-500">
              Websites · Branding · Digital Systems
            </div>
          </div>
        </div>
      </header>

      {/* Center Card */}
      <main className="mx-auto w-full max-w-4xl my-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="overflow-hidden rounded-3xl border border-blue-200/90 bg-gradient-to-br from-[#EAF2FF] via-white to-[#FFF1E6] shadow-sm"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />

          <div className="p-6 sm:p-10 lg:p-12 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1 text-xs font-semibold text-orange-700">
                <Clock className="h-3.5 w-3.5 animate-pulse" />
                COMING SOON · REVAMP IN PROGRESS
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                {settings.headline}
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {settings.subheadline}
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {CAPABILITIES.map((cap) => {
                  const Icon = cap.icon;
                  return (
                    <div
                      key={cap.label}
                      className="rounded-2xl border border-blue-100/90 bg-white/95 px-3 py-2.5 flex items-center gap-2.5 shadow-2xs"
                    >
                      <span
                        className={`h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 ${cap.tone}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold text-slate-800">{cap.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href="https://wa.me/917013906671"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 text-sm font-semibold text-white shadow-xs transition"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp Us
                </a>
              </div>
            </div>

            {/* Right Quick Enquiry / Notify Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-100 bg-[#F7FAFF] p-5 sm:p-6 space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#1565d8]">
                    <ShieldCheck className="h-3.5 w-3.5" /> Quick Enquiry
                  </span>
                  <h2 className="mt-1 text-base font-bold text-slate-900">
                    Need to start a project now?
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Even during our website revamp, our studio is open for new client projects.
                  </p>
                </div>

                {submitted ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center space-y-2">
                    <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
                    <div className="text-sm font-semibold text-emerald-950">Enquiry Received!</div>
                    <p className="text-xs text-emerald-800">
                      We will contact you shortly on your phone/WhatsApp.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="text-xs font-semibold text-[#1565d8] hover:underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleNotifySubmit} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name or business"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1565d8] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="text"
                        required
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1565d8] focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      {submitting ? "Sending..." : "Request Callback"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Subtle Footer */}
      <footer className="mx-auto w-full max-w-5xl flex flex-wrap items-center justify-center sm:justify-between gap-3 text-xs text-slate-500">
        <span>© {new Date().getFullYear()} Dev Creative Works. All rights reserved.</span>
      </footer>
    </div>
  );
}
