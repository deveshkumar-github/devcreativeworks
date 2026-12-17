import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  Sparkles,
} from "lucide-react";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  business_name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email")
    .max(255)
    .optional()
    .or(z.literal("")),
  phone: z.string().trim().min(6, "Please enter a valid phone or WhatsApp number").max(20),
  project_details: z.string().trim().min(5, "Tell us a bit about your project").max(2000),
});

const SERVICES = [
  "Website Design",
  "Branding & Identity",
  "Web App / Software",
  "AI Automation",
  "E-Commerce",
  "Digital Growth",
];

const TIMELINES = ["Launch ASAP", "2–4 Weeks", "1–2 Months", "Exploring"];

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Share Your Vision",
    desc: "Pick what you need and tell us about your business goals.",
  },
  {
    step: "02",
    title: "1-on-1 Discovery Call",
    desc: "Free 20-minute strategy session to align on scope and ideas.",
  },
  {
    step: "03",
    title: "Roadmap & Kickoff",
    desc: "Receive a clear proposal, transparent pricing, and launch timeline.",
  },
];

export function Contact() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [timeline, setTimeline] = useState<string>("2–4 Weeks");
  const [form, setForm] = useState({
    name: "",
    business_name: "",
    email: "",
    phone: "",
    project_details: "",
  });

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service],
    );
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    const tagsPrefix = [
      selectedServices.length > 0 ? `Services: ${selectedServices.join(", ")}` : "",
      timeline ? `Timeline: ${timeline}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const combinedDetails = tagsPrefix
      ? `[${tagsPrefix}]\n\n${form.project_details.trim()}`
      : form.project_details;

    const parsed = schema.safeParse({
      ...form,
      project_details: combinedDetails,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Please check the form");
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("contacts").insert(parsed.data);
    setLoading(false);

    if (error) {
      toast.error("Could not submit. Please try again.");
      return;
    }

    toast.success("Consultation requested! We'll be in touch shortly.");
    setSubmitted(true);
    setForm({ name: "", business_name: "", email: "", phone: "", project_details: "" });
    setSelectedServices([]);
  }

  return (
    <section
      id="contact"
      className="mx-3 sm:mx-6 my-8 overflow-hidden rounded-[32px] sm:rounded-[40px] bg-[linear-gradient(135deg,#03563E_0%,#005E46_58%,#267242_100%)] py-16 sm:py-24 text-white relative shadow-[0_28px_70px_-24px_rgba(0,94,70,0.45)]"
    >
      {/* Ambient lighting */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#CBD810]/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 -left-24 h-96 w-96 rounded-full bg-[#8ADFF0]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Headline + Process + Direct Channels */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 space-y-8"
          >
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#CBD810] backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#CBD810] animate-pulse" />
                Book a Consultation
              </div>

              <h2 className="mt-5 text-3xl sm:text-4xl lg:text-[2.9rem] font-bold tracking-tight leading-[1.08] text-white">
                Ready to build{" "}
                <span className="font-serif italic font-normal text-[#CBD810]">
                  something great?
                </span>
              </h2>

              <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
                Let&apos;s craft a digital identity and product experience that represents your
                vision and drives measurable growth.
              </p>
            </div>

            {/* 3-Step Consultation Process */}
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
                How It Works
              </div>
              <div className="space-y-2.5">
                {PROCESS_STEPS.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, x: -14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#CBD810] text-xs font-bold text-[#071B36] tabular-nums">
                      {item.step}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <p className="mt-0.5 text-xs text-white/70 leading-relaxed">{item.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Direct Contact Channels */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a
                href="https://wa.me/919999999999"
                target="_blank"
                rel="noreferrer"
                className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-left transition hover:bg-white/15"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#CBD810]/20 text-[#CBD810]">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-white/65">WhatsApp</div>
                  <div className="text-xs font-semibold text-white truncate group-hover:text-[#CBD810] transition-colors">
                    +91 99999 99999
                  </div>
                </div>
              </a>

              <a
                href="mailto:hello@devcreativeworks.in"
                className="group flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-left transition hover:bg-white/15"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-white/65">Email</div>
                  <div className="text-xs font-semibold text-white truncate group-hover:text-[#CBD810] transition-colors">
                    hello@devcreativeworks.in
                  </div>
                </div>
              </a>
            </div>

            <div className="inline-flex items-center gap-2 text-xs text-white/70">
              <Clock className="h-3.5 w-3.5 text-[#CBD810]" />
              <span>Typical response time: under 2 business hours</span>
            </div>
          </motion.div>

          {/* Right Column: Interactive Consultation Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-7"
          >
            <div className="rounded-[28px] bg-white p-6 sm:p-9 text-[#071B36] shadow-2xl">
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    className="py-10 text-center space-y-5"
                  >
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-[#005E46] ring-1 ring-emerald-200">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <div className="space-y-2 max-w-md mx-auto">
                      <h3 className="text-2xl font-bold tracking-tight text-[#071B36]">
                        Consultation{" "}
                        <span className="font-serif italic font-normal text-[#005E46]">
                          Confirmed
                        </span>
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Thank you for reaching out! Our team has received your project brief and
                        will contact you shortly to schedule your 1-on-1 discovery session.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 text-sm font-semibold text-[#071B36] hover:bg-slate-100 transition"
                    >
                      Submit Another Inquiry
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={submit}
                    className="space-y-5"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#071B36]">
                          Schedule Your Free Strategy Call
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Select your focus areas and share a few details below.
                        </p>
                      </div>
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#EEF8FF] px-3 py-1 text-[11px] font-semibold text-[#005E46]">
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                        Free 20-Min Call
                      </span>
                    </div>

                    {/* Service Pills */}
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        What can we help you build?
                      </label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {SERVICES.map((srv) => {
                          const active = selectedServices.includes(srv);
                          return (
                            <button
                              key={srv}
                              type="button"
                              onClick={() => toggleService(srv)}
                              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                active
                                  ? "bg-[#005E46] text-white shadow-2xs"
                                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#005E46]/40 hover:bg-white"
                              }`}
                            >
                              {srv}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Form Fields */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      <Field
                        label="Your Name *"
                        placeholder="e.g. Aarav Sharma"
                        value={form.name}
                        onChange={(v) => setForm({ ...form, name: v })}
                      />
                      <Field
                        label="Business / Brand"
                        placeholder="e.g. Studio Loom"
                        value={form.business_name}
                        onChange={(v) => setForm({ ...form, business_name: v })}
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <Field
                        label="Phone / WhatsApp *"
                        placeholder="+91 98765 43210"
                        value={form.phone}
                        onChange={(v) => setForm({ ...form, phone: v })}
                      />
                      <Field
                        label="Email Address"
                        type="email"
                        placeholder="you@company.com"
                        value={form.email}
                        onChange={(v) => setForm({ ...form, email: v })}
                      />
                    </div>

                    {/* Timeline Selector */}
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Target Timeline
                      </label>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {TIMELINES.map((t) => {
                          const active = timeline === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setTimeline(t)}
                              className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                                active
                                  ? "bg-[#CBD810] text-[#071B36] shadow-2xs"
                                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Project Details */}
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Project Details *
                      </label>
                      <textarea
                        value={form.project_details}
                        onChange={(e) => setForm({ ...form, project_details: e.target.value })}
                        rows={3}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                        placeholder="Tell us about your goals, reference sites, or what you'd like to launch..."
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="group w-full h-12 rounded-xl bg-[#005E46] text-white font-semibold text-sm shadow-sm hover:bg-[#03563E] active:scale-[0.99] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      <Sparkles className="h-4 w-4 text-[#CBD810]" />
                      {loading ? "Booking Your Call..." : "Book Free Consultation"}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
      />
    </div>
  );
}
