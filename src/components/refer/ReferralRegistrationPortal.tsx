import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import {
  sendReferralOtp,
  submitClientReferral,
  verifyReferralOtp,
  type ResolvedReferrer,
} from "@/lib/referral.functions";
import {
  BUDGET_OPTIONS,
  BUSINESS_CATEGORIES,
  CONTACT_METHODS,
  REFERRAL_SERVICES,
} from "@/lib/referral-meta";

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
  const sendOtpFn = useServerFn(sendReferralOtp);
  const verifyOtpFn = useServerFn(verifyReferralOtp);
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

  // Preserve referral attribution across page refreshes & navigation
  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentUrl = window.location.href;
    const baseRefUrl = `${window.location.origin}/refer/${resolved.referralCode || code}`;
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

  // Section A: Business Information
  const [businessName, setBusinessName] = useState("");
  const [businessCategory, setBusinessCategory] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");

  // OTP Verification State
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [verifiedToken, setVerifiedToken] = useState("");
  const [verifiedMobile, setVerifiedMobile] = useState("");

  // Section B: Business Requirements
  const [interestedServices, setInterestedServices] = useState<string[]>([]);
  const [requirements, setRequirements] = useState("");
  const [expectedBudget, setExpectedBudget] = useState("");
  const [preferredContactMethod, setPreferredContactMethod] = useState<string>("WhatsApp");

  const [submitting, setSubmitting] = useState(false);
  const [submittedEnquiryId, setSubmittedEnquiryId] = useState<string | null>(null);

  const effectiveWhatsapp = sameAsMobile ? mobileNumber : whatsappNumber;
  const isOtpVerified = !!verifiedToken && verifiedMobile === mobileNumber.trim();

  async function handleSendOtp() {
    if (!mobileNumber.trim()) {
      toast.error("Please enter your mobile number first.");
      return;
    }
    setOtpSending(true);
    try {
      const res = await sendOtpFn({ data: { mobile: mobileNumber } });
      setChallengeToken(res.challengeToken);
      setDemoOtp(res.demoOtp);
      setVerifiedToken("");
      setOtpInput("");
      toast.success(
        res.demoOtp
          ? `Verification OTP generated: ${res.demoOtp}`
          : "OTP sent to your mobile number",
      );
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyOtp() {
    if (!challengeToken) {
      toast.error("Please request an OTP first.");
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await verifyOtpFn({
        data: { mobile: mobileNumber, otp: otpInput, challengeToken },
      });
      setVerifiedToken(res.verifiedToken);
      setVerifiedMobile(mobileNumber.trim());
      setDemoOtp(null);
      toast.success("Mobile number verified");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setOtpVerifying(false);
    }
  }

  function toggleService(service: string) {
    setInterestedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isOtpVerified) {
      toast.error("Please verify your mobile number with OTP before submitting.");
      return;
    }
    if (interestedServices.length === 0) {
      toast.error("Please select at least one interested service.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitFn({
        data: {
          referralCode: attribution.referralCode,
          landingPageUrl: landingUrl,
          businessName,
          businessCategory,
          contactPerson,
          mobileNumber,
          whatsappNumber: effectiveWhatsapp,
          email,
          city,
          state: stateName,
          interestedServices,
          requirements,
          expectedBudget: expectedBudget || undefined,
          preferredContactMethod,
          verifiedToken,
        },
      });
      setSubmittedEnquiryId(res.enquiryId);
      toast.success("Business enquiry registered successfully!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="portal-shell min-h-screen bg-gradient-to-br from-sky-50/70 via-slate-50 to-teal-50/50 text-slate-900">
      <Header />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {!resolved.valid ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"
          >
            <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Invalid Referral Link</h1>
            <p className="mt-2 text-sm text-slate-500">
              The referral code <span className="font-mono font-semibold">{code}</span> is invalid
              or no longer active.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800 transition"
            >
              Visit Dev Creative Works
            </Link>
          </motion.div>
        ) : submittedEnquiryId ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border border-emerald-200 bg-white p-8 sm:p-10 text-center shadow-sm"
          >
            <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-5">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              Enquiry ID: {submittedEnquiryId}
            </span>
            <h1 className="mt-4 text-2xl sm:text-3xl font-semibold text-slate-900">
              Thank You! Your Enquiry Is Registered
            </h1>
            <p className="mx-auto mt-2.5 max-w-lg text-sm text-slate-500 leading-relaxed">
              Our solutions team has received your requirements via{" "}
              <span className="font-semibold text-slate-800">{attribution.referrerClientName}</span>
              &apos;s referral ({attribution.referralCode}). We will contact you via{" "}
              <span className="font-medium text-slate-700">{preferredContactMethod}</span> shortly.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700 transition"
              >
                Explore Dev Creative Works
              </Link>
              <a
                href="https://wa.me/917013906671"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-medium text-emerald-700 hover:bg-emerald-100 transition"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {/* Invited Banner */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-blue-100 bg-white p-6 sm:p-8 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white border border-slate-200 p-2 shadow-2xs flex items-center justify-center shrink-0">
                  {resolved.referrerLogoUrl ? (
                    <img
                      src={resolved.referrerLogoUrl}
                      alt={resolved.referrerClientName}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Sparkles className="h-7 w-7 text-blue-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-700 ring-1 ring-inset ring-teal-200">
                    <ShieldCheck className="h-3.5 w-3.5" /> Partner Referral Invitation
                  </div>
                  <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                    Register Your Business Enquiry
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Introduced by{" "}
                    <span className="font-semibold text-slate-900">
                      {attribution.referrerClientName}
                    </span>{" "}
                    · Referral Code{" "}
                    <span className="font-mono font-semibold text-blue-600">
                      {attribution.referralCode}
                    </span>
                  </p>
                </div>
              </div>
            </motion.section>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* SECTION A: Business Information */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
              >
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                  <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Section A · Business Information
                    </h2>
                    <p className="text-xs text-slate-500">All fields are required</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="1. Business / Company Name *">
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Acme Retail Pvt Ltd"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="2. Business Category *">
                    <select
                      required
                      value={businessCategory}
                      onChange={(e) => setBusinessCategory(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select category</option>
                      {BUSINESS_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="3. Contact Person Name *">
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="Your full name"
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </FormField>

                  <FormField label="6. Email Address *">
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </FormField>
                </div>

                {/* Mobile Number + OTP Verification */}
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
                  <div className="grid sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-7">
                      <FormField label="4. Mobile Number (OTP Verification Required) *">
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="tel"
                            inputMode="tel"
                            required
                            value={mobileNumber}
                            onChange={(e) => {
                              setMobileNumber(e.target.value);
                              if (verifiedMobile && e.target.value.trim() !== verifiedMobile) {
                                setVerifiedToken("");
                              }
                            }}
                            placeholder="10-digit mobile number"
                            className={`${inputClass} pl-9 bg-white`}
                          />
                        </div>
                      </FormField>
                    </div>
                    <div className="sm:col-span-5 flex items-center gap-2">
                      {isOtpVerified ? (
                        <div className="h-10 w-full rounded-xl bg-emerald-50 border border-emerald-200 px-3 text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" /> Mobile Verified
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={otpSending}
                          className="h-10 w-full rounded-xl bg-slate-900 px-4 text-xs font-medium text-white hover:bg-blue-600 transition disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                        >
                          {otpSending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {challengeToken ? "Resend OTP" : "Send OTP"}
                        </button>
                      )}
                    </div>
                  </div>

                  {!isOtpVerified && challengeToken && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200/70">
                      {demoOtp && (
                        <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900 flex items-center justify-between gap-2">
                          <span>
                            Verification code: <strong className="font-mono">{demoOtp}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setOtpInput(demoOtp)}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            Auto-fill
                          </button>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                          placeholder="Enter 6-digit OTP"
                          className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono tracking-widest text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          disabled={otpVerifying || otpInput.length !== 6}
                          className="h-10 rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white hover:bg-emerald-700 transition disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                          {otpVerifying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Verify OTP
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* WhatsApp + City + State */}
                <div className="grid sm:grid-cols-3 gap-4">
                  <FormField label="5. WhatsApp Number *">
                    <input
                      type="tel"
                      required
                      disabled={sameAsMobile}
                      value={effectiveWhatsapp}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="WhatsApp number"
                      className={`${inputClass} ${sameAsMobile ? "bg-slate-100 text-slate-500" : ""}`}
                    />
                    <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sameAsMobile}
                        onChange={(e) => setSameAsMobile(e.target.checked)}
                        className="accent-blue-600 rounded"
                      />
                      Same as mobile
                    </label>
                  </FormField>

                  <FormField label="7. City *">
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Hyderabad"
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                  </FormField>

                  <FormField label="8. State *">
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="e.g. Telangana"
                      className={inputClass}
                    />
                  </FormField>
                </div>
              </motion.section>

              {/* SECTION B: Business Requirements */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
              >
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                  <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Section B · Business Requirements
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select services and tell us what you&apos;re looking to build
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700">
                    9. Interested Service(s) *
                  </label>
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {REFERRAL_SERVICES.map((service) => {
                      const active = interestedServices.includes(service);
                      return (
                        <button
                          key={service}
                          type="button"
                          onClick={() => toggleService(service)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                            active
                              ? "border-blue-500 bg-blue-50/70 text-blue-900 shadow-2xs"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <span>{service}</span>
                          <span
                            className={`h-4 w-4 rounded flex items-center justify-center border ${
                              active
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {active && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <FormField label="10. Brief Description of Requirements *">
                  <textarea
                    required
                    rows={4}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Share your goals, timeline, features, or reference links..."
                    className={inputClass}
                  />
                </FormField>

                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="11. Expected Budget (Optional)">
                    <select
                      value={expectedBudget}
                      onChange={(e) => setExpectedBudget(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select budget range</option>
                      {BUDGET_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="12. Preferred Contact Method *">
                    <div className="grid grid-cols-2 gap-2">
                      {CONTACT_METHODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPreferredContactMethod(m)}
                          className={`h-10 rounded-xl border text-xs font-medium transition ${
                            preferredContactMethod === m
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </FormField>
                </div>
              </motion.section>

              {/* SECTION C: Auto-Captured Referral Attribution */}
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Lock className="h-3.5 w-3.5 text-teal-600" />
                    Section C · Verified Referral Attribution (Auto-Captured)
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Info className="h-3 w-3" /> Read-only
                  </span>
                </div>

                <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl bg-white border border-slate-200/80 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Referral Code
                    </div>
                    <div className="mt-0.5 font-mono font-semibold text-blue-600">
                      {attribution.referralCode}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200/80 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Referring Client
                    </div>
                    <div className="mt-0.5 font-medium text-slate-900 truncate">
                      {attribution.referrerClientName}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      ID: {attribution.referrerClientId || "Verified"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200/80 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Captured Timestamp
                    </div>
                    <div className="mt-0.5 text-slate-700 tabular-nums">
                      {new Date(attribution.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200/80 px-3 py-2 text-[11px] text-slate-500 truncate">
                  <span className="font-medium text-slate-700">Landing URL:</span>{" "}
                  <span className="font-mono">{attribution.landingPageUrl}</span>
                </div>
              </motion.section>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-500">
                  {isOtpVerified
                    ? "Mobile verified — ready to submit."
                    : "Verify your mobile number via OTP in Section A to enable submission."}
                </p>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  type="submit"
                  disabled={submitting || !isOtpVerified}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>
                      Submit Business Enquiry <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15";

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-700">{label}</label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
