import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { submitClientReferral, type ResolvedReferrer } from "@/lib/referral.functions";
import { buildReferralLink } from "@/lib/referral-meta";
import { useSiteLogo } from "@/lib/use-site-logo";
import { playBookingSuccessSound } from "@/lib/sound";
import { LogoMarquee } from "@/components/site/LogoMarquee";
import { Testimonials } from "@/components/site/Testimonials";
import { Footer } from "@/components/site/Footer";
import { HowItWorksFlow } from "@/components/site/HowItWorksFlow";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { ReferralProjectsShowcase } from "@/components/refer/ReferralProjectsShowcase";

const ATTR_KEY = "dcw_ref_attribution_v1";

type SavedAttribution = {
  referralCode: string;
  referrerClientId: string;
  referrerClientName: string;
  referralLink: string;
  landingPageUrl: string;
  createdAt: string;
};

const SERVICES = [
  "Website Design",
  "Branding & Identity",
  "Web App / Software",
  "AI Automation",
  "E-Commerce",
  "Digital Growth",
  "Other",
];

const TIMELINES = ["Launch ASAP", "2–4 Weeks", "1–2 Months", "Exploring"];

export function ReferralRegistrationPortal({
  code,
  resolved,
}: {
  code: string;
  resolved: ResolvedReferrer;
}) {
  const siteLogoUrl = useSiteLogo();
  const submitFn = useServerFn(submitClientReferral);

  const [landingUrl, setLandingUrl] = useState(`/refer/${code}`);
  const [attribution, setAttribution] = useState<SavedAttribution>({
    referralCode: resolved.referralCode || code.toUpperCase(),
    referrerClientId: resolved.referrerClientId || "",
    referrerClientName: resolved.referrerClientName || "",
    referralLink: `/refer/${resolved.referralCode || code}`,
    landingPageUrl: `/refer/${code}`,
    createdAt: resolved.createdAt || new Date().toISOString(),
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentUrl = window.location.href;
    const baseRefUrl = buildReferralLink(window.location.origin, resolved.referralCode || code);
    setLandingUrl(currentUrl);

    if (resolved.valid) {
      const next: SavedAttribution = {
        referralCode: resolved.referralCode,
        referrerClientId: resolved.referrerClientId || "",
        referrerClientName: resolved.referrerClientName,
        referralLink: baseRefUrl,
        landingPageUrl: currentUrl,
        createdAt: resolved.createdAt || new Date().toISOString(),
      };
      setAttribution(next);
      try {
        window.sessionStorage.setItem(ATTR_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    } else {
      try {
        const saved = window.sessionStorage.getItem(ATTR_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as SavedAttribution;
          if (parsed.referralCode === code.toUpperCase()) {
            setAttribution(parsed);
          }
        }
      } catch {
        /* ignore */
      }
    }
  }, [code, resolved]);

  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [otherService, setOtherService] = useState<string>("");
  const [timeline, setTimeline] = useState<string>("2–4 Weeks");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [helpWith, setHelpWith] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{
    enquiryId: string;
    referralCode: string;
    referrerClientName: string;
  } | null>(null);

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service],
    );
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const digits = phone.replace(/\D/g, "");
    if (!cleanName) {
      toast.error("Please enter your name.");
      return;
    }
    if (digits.length < 7) {
      toast.error("Please enter a valid phone or WhatsApp number.");
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    const resolvedServices = selectedServices
      .map((s) => (s === "Other" && otherService.trim() ? `Other: ${otherService.trim()}` : s))
      .filter(Boolean);

    const tagsPrefix = [
      resolvedServices.length > 0 ? `Services: ${resolvedServices.join(", ")}` : "",
      timeline ? `Timeline: ${timeline}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const combinedRequirements = tagsPrefix
      ? helpWith.trim()
        ? `[${tagsPrefix}]\n\n${helpWith.trim()}`
        : `[${tagsPrefix}]`
      : helpWith.trim();

    setSubmitting(true);
    try {
      const res = await submitFn({
        data: {
          referralCode: attribution.referralCode || code.toUpperCase(),
          landingPageUrl: landingUrl,
          contactPerson: cleanName,
          businessName: business.trim(),
          email: email.trim(),
          mobileNumber: `+91 ${digits}`,
          requirements: combinedRequirements,
        },
      });
      setSubmitted({
        enquiryId: res.enquiryId,
        referralCode: res.referralCode,
        referrerClientName: res.referrerClientName,
      });
      playBookingSuccessSound();
      toast.success("Consultation requested! We'll be in touch shortly.");
    } catch (err) {
      toast.error((err as Error).message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!resolved.valid) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#022c22_0%,#005E46_48%,#03563E_80%,#071B36_100%)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-white/20 bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#071B36]">Invalid Referral Link</h1>
          <p className="mt-2 text-sm text-slate-600">
            The referral code <span className="font-mono font-semibold">{code.toUpperCase()}</span>{" "}
            is invalid or no longer active. Please check the link shared with you.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#005E46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#03563E] transition"
          >
            Go to Dev Creative Works <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F5F3] relative">
      {/* Top Announcement Marquee */}
      <a
        href="#consult-form"
        className="block bg-[#071B36] text-white py-2.5 overflow-hidden border-b border-white/10 hover:bg-[#0a2346] transition-colors"
      >
        <motion.div
          className="flex w-max items-center gap-8 text-xs font-semibold tracking-wide"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        >
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 shrink-0">
              <span className="inline-flex items-center gap-2">
                <span className="rounded-full bg-[#CBD810] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#071B36]">
                  FREE
                </span>
                Book Your Free 20-Min Strategy Call Now
              </span>
              <span className="text-white/30">•</span>
              <span className="inline-flex items-center gap-2">
                <span className="rounded-full bg-[#CBD810] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#071B36]">
                  FREE
                </span>
                Custom Digital Roadmap &amp; Brand Audit Included
              </span>
              <span className="text-white/30">•</span>
              <span>Zero Obligation · Reply Under 2 Hours</span>
              <span className="text-white/30">•</span>
              <span>Limited Weekly Slots Available</span>
              <span className="text-white/30">•</span>
            </div>
          ))}
        </motion.div>
      </a>

      {/* Subtle architectural dot-grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.35] bg-[radial-gradient(#005E46_0.8px,transparent_0.8px)] [background-size:24px_24px]"
      />

      <div className="relative pt-3 sm:pt-5 pb-4">
        <section className="mx-3 sm:mx-6 rounded-[32px] sm:rounded-[40px] bg-[linear-gradient(135deg,#03563E_0%,#005E46_58%,#267242_100%)] text-white relative overflow-hidden py-8 sm:py-12 px-4 sm:px-6 lg:px-10 shadow-[0_28px_70px_-24px_rgba(0,94,70,0.45)]">
          {/* Ambient lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#CBD810]/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-24 h-96 w-96 rounded-full bg-[#8ADFF0]/15 blur-3xl"
          />

          <div className="relative mx-auto w-full max-w-7xl">
            {/* Top Brand Bar */}
            <div className="mb-8 sm:mb-10 flex items-center justify-between gap-4">
              <Link to="/" className="inline-flex items-center gap-2.5 group">
                <div className="h-10 w-10 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center transition-transform group-hover:scale-105">
                  <img
                    src={siteLogoUrl}
                    alt="Dev Creative Works"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                    DEV CREATIVE WORKS
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-[#CBD810]">
                    Digital Creative &amp; Tech Agency
                  </div>
                </div>
              </Link>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 transition"
              >
                Visit Website <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-10 lg:gap-12 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Headline + Process + Direct Channels */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-5 space-y-8"
              >
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#CBD810] backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-[#CBD810] animate-pulse" />
                    Book a Consultation
                  </div>

                  <h1 className="mt-5 text-3xl sm:text-4xl lg:text-[2.9rem] font-bold tracking-tight leading-[1.08] text-white">
                    Ready to build{" "}
                    <span className="font-serif italic font-normal text-[#CBD810]">
                      something great?
                    </span>
                  </h1>

                  <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
                    Let&apos;s craft a digital identity and product experience that represents your
                    vision and drives measurable growth.
                  </p>
                </div>

                {/* 3-Step Animated Consultation Flow */}
                <HowItWorksFlow />

                {/* Direct Contact Channels */}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <a
                    href="https://wa.me/917013906671"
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
                        +91 70139 06671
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
                id="consult-form"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="lg:col-span-7 scroll-mt-6"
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
                          <h2 className="text-2xl font-bold tracking-tight text-[#071B36]">
                            Consultation{" "}
                            <span className="font-serif italic font-normal text-[#005E46]">
                              Confirmed
                            </span>
                          </h2>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            Thank you, <span className="font-semibold text-[#071B36]">{name}</span>!
                            Our team has received your project brief and will contact you shortly to
                            schedule your 1-on-1 discovery session.
                          </p>
                        </div>
                        <Link
                          to="/"
                          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#005E46] px-6 text-sm font-semibold text-white hover:bg-[#03563E] transition"
                        >
                          Explore Dev Creative Works <ArrowRight className="h-4 w-4" />
                        </Link>
                      </motion.div>
                    ) : (
                      <motion.form
                        key="form"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onSubmit={handleSubmit}
                        className="space-y-5"
                      >
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                          <div>
                            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#071B36]">
                              Book Your{" "}
                              <span className="inline-block rounded-md bg-[#CBD810] px-2 py-0.5 text-[#071B36] font-extrabold">
                                FREE
                              </span>{" "}
                              Strategy Call Now
                            </h2>
                            <p className="text-xs text-slate-500 mt-1">
                              Select your focus areas and claim your free 1-on-1 discovery session.
                            </p>
                          </div>
                          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-[#005E46] shrink-0">
                            <CalendarCheck2 className="h-3.5 w-3.5" />
                            100% FREE · 20 Min
                          </span>
                        </div>

                        {/* Lead-Capturing Value Bonus Strip */}
                        <div className="rounded-2xl border border-[#CBD810]/60 bg-[#F9FCE8] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#071B36]">
                            <Sparkles className="h-4 w-4 shrink-0 text-[#005E46]" />
                            <span>
                              Includes a <strong className="text-[#005E46]">FREE</strong> Custom
                              Roadmap &amp; Brand Audit
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#005E46]">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Only 4 slots left this week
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
                          {selectedServices.includes("Other") && (
                            <input
                              type="text"
                              value={otherService}
                              onChange={(e) => setOtherService(e.target.value)}
                              placeholder="Tell us what else you'd like to build..."
                              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-xs text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          )}
                        </div>

                        {/* Form Fields */}
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Your Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="e.g. Aarav Sharma"
                              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Business / Brand
                            </label>
                            <input
                              type="text"
                              value={business}
                              onChange={(e) => setBusiness(e.target.value)}
                              placeholder="e.g. Studio Loom"
                              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          </div>
                          {selectedServices.includes("Other") && (
                            <input
                              type="text"
                              value={otherService}
                              onChange={(e) => setOtherService(e.target.value)}
                              placeholder="Tell us what else you'd like to build..."
                              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-xs text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          )}
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Phone / WhatsApp *
                            </label>
                            <div className="mt-1.5 flex items-stretch rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden focus-within:border-[#005E46] focus-within:bg-white transition-colors">
                              <div className="inline-flex items-center gap-1.5 bg-slate-100/80 border-r border-slate-200 px-3 text-xs font-semibold text-[#071B36] shrink-0 select-none">
                                <span aria-hidden="true">🇮🇳</span>
                                <span>+91</span>
                              </div>
                              <input
                                type="tel"
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="98xxxxxxx"
                                className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Email Address
                            </label>
                            <input
                              type="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@company.com"
                              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          </div>
                          {selectedServices.includes("Other") && (
                            <input
                              type="text"
                              value={otherService}
                              onChange={(e) => setOtherService(e.target.value)}
                              placeholder="Tell us what else you'd like to build..."
                              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-xs text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          )}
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
                          {selectedServices.includes("Other") && (
                            <input
                              type="text"
                              value={otherService}
                              onChange={(e) => setOtherService(e.target.value)}
                              placeholder="Tell us what else you'd like to build..."
                              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-xs text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors"
                            />
                          )}
                        </div>

                        {/* Project Details */}
                        <div>
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            What do you need help with?
                          </label>
                          <textarea
                            rows={3}
                            value={helpWith}
                            onChange={(e) => setHelpWith(e.target.value)}
                            placeholder="Tell us about your goals, reference sites, or what you'd like to launch..."
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none focus:border-[#005E46] focus:bg-white transition-colors resize-none"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="group w-full h-12 rounded-xl bg-[#005E46] text-white font-semibold text-sm shadow-sm hover:bg-[#03563E] active:scale-[0.99] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                        >
                          {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <span className="rounded-full bg-[#CBD810] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#071B36]">
                              FREE
                            </span>
                          )}
                          {submitting ? "Booking Your Call..." : "Book Your Free Call Now"}
                          {!submitting && (
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          )}
                        </button>
                        <p className="text-center text-[11px] font-medium text-slate-500">
                          100% Free · Zero obligation · Instant WhatsApp &amp; call confirmation
                        </p>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Brands & Businesses We've Worked With */}
        <div className="my-6">
          <LogoMarquee />
        </div>

        {/* Our Projects Showcase (Marquee on Desktop, Stacked Blur Deck on Mobile) */}
        <ReferralProjectsShowcase />

        {/* Client Reviews / Testimonials */}
        <Testimonials />

        {/* Branded Footer */}
        <Footer />
      </div>
      <WhatsAppFab />
    </div>
  );
}
