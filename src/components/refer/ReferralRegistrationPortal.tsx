import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  ShieldAlert,
  User,
} from "lucide-react";
import { submitClientReferral, type ResolvedReferrer } from "@/lib/referral.functions";
import { buildReferralLink } from "@/lib/referral-meta";
import { useSiteLogo } from "@/lib/use-site-logo";

const ATTR_KEY = "dcw_ref_attribution_v1";

type SavedAttribution = {
  referralCode: string;
  referrerClientId: string;
  referrerClientName: string;
  referralLink: string;
  landingPageUrl: string;
  createdAt: string;
};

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const digits = phone.replace(/\D/g, "");
    if (!cleanName) {
      toast.error("Please enter your name.");
      return;
    }
    if (digits.length < 7) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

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
          requirements: helpWith.trim(),
        },
      });
      setSubmitted({
        enquiryId: res.enquiryId,
        referralCode: res.referralCode,
        referrerClientName: res.referrerClientName,
      });
      toast.success("Details submitted! Your enquiry is now tracked.");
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
    <div className="min-h-screen bg-[linear-gradient(155deg,#022c22_0%,#005E46_48%,#03563E_80%,#071B36_100%)] relative flex flex-col items-center justify-center px-4 py-10 overflow-hidden">
      <div
        className="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-[#8ADFF0]/20 blur-[130px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#CBD810]/15 blur-[130px]"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-lg">
        {/* Top Brand & Referral Attribution */}
        <div className="mb-5 flex flex-col items-center text-center gap-3">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center">
              <img
                src={siteLogoUrl}
                alt="Dev Creative Works"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              Dev Creative Works
            </span>
          </Link>
        </div>

        {/* Form or Success Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="rounded-3xl border border-white/20 bg-white p-6 sm:p-8 shadow-[0_24px_65px_-16px_rgba(2,44,34,0.5)]"
        >
          {submitted ? (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 text-[#005E46] flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-[#071B36]">Details Submitted!</h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Thank you, <span className="font-semibold text-[#071B36]">{name}</span>. Our team
                  will reach out shortly.
                </p>
              </div>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#005E46] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#03563E] transition"
              >
                Explore Dev Creative Works <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#071B36]">
                  Submit your details
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Share a few quick details and we&apos;ll get back to you right away.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#071B36] mb-1.5">
                  Your name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 transition focus:border-[#005E46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#005E46]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#071B36] mb-1.5">
                  Business
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={business}
                    onChange={(e) => setBusiness(e.target.value)}
                    placeholder="Your business or brand name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 transition focus:border-[#005E46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#005E46]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#071B36] mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 transition focus:border-[#005E46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#005E46]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#071B36] mb-1.5">
                  Phone <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-stretch rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden focus-within:border-[#005E46] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#005E46]/15 transition">
                  <div className="inline-flex items-center gap-1.5 bg-slate-100/80 border-r border-slate-200 px-3 text-xs font-semibold text-[#071B36] shrink-0 select-none">
                    <span aria-hidden="true">🇮🇳</span>
                    <span>+91</span>
                  </div>
                  <div className="relative flex-1">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98xxxxxxx"
                      className="w-full bg-transparent pl-8 pr-3.5 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#071B36] mb-1.5">
                  What do you need help with?
                </label>
                <div className="relative">
                  <MessageSquareText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <textarea
                    rows={3}
                    value={helpWith}
                    onChange={(e) => setHelpWith(e.target.value)}
                    placeholder="Website, branding, software, AI automation..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2.5 text-sm text-[#071B36] placeholder:text-slate-400 transition focus:border-[#005E46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#005E46]/15 resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#005E46] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#03563E] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
