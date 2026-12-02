import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "motion/react";
import { clientPortalLogin } from "@/lib/payments.functions";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useSiteLogo } from "@/lib/use-site-logo";
import { PortalCaptureGuard } from "@/components/portal/PortalCaptureGuard";

export const Route = createFileRoute("/client-portal/")({
  head: () => ({
    meta: [
      { title: "Client Portal Login — Dev Creative Works" },
      {
        name: "description",
        content:
          "Sign in with your allotted phone number and invite code to access your project portal.",
      },
    ],
  }),
  component: ClientPortalLoginPage,
});

type MatchedPortal = {
  uid: string;
  title: string;
  logo_url: string | null;
  slug: string;
};

function ClientPortalLoginPage() {
  const siteLogoUrl = useSiteLogo();
  const navigate = useNavigate();
  const login = useServerFn(clientPortalLogin);

  const [phone, setPhone] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [noAccess, setNoAccess] = useState(false);
  const [portals, setPortals] = useState<MatchedPortal[]>([]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim() || !inviteCode.trim()) return;
    if (!acceptedTerms) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    setLoading(true);
    setNoAccess(false);
    setPortals([]);

    try {
      const res = await login({ data: { phone, inviteCode, acceptedTerms } });
      if (!res.authorized || res.portals.length === 0) {
        setNoAccess(true);
        return;
      }
      if (res.portals.length === 1) {
        navigate({ to: "/client-portal/$uid", params: { uid: res.portals[0].uid } });
        return;
      }
      setPortals(res.portals);
    } catch {
      setNoAccess(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PortalCaptureGuard portalLabel="Portal Login">
      <div className="portal-shell min-h-screen bg-[#F7FAFF] flex flex-col justify-center px-3.5 sm:px-6 py-8 sm:py-12">
        <div className="mx-auto w-full max-w-lg">
          <div className="mb-5 flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:text-[#1565d8] hover:border-blue-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to website
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
              <Lock className="h-3 w-3" /> Dual-Verified Portal Access
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden rounded-3xl border border-blue-200/80 bg-white shadow-sm"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />

            <div className="bg-[#F7FAFF] border-b border-blue-100 px-6 py-5 sm:px-8 flex items-center gap-3">
              <motion.div
                whileHover={{ scale: 1.06, rotate: -3 }}
                className="h-11 w-11 rounded-2xl border border-blue-100 bg-white p-2 shadow-2xs flex items-center justify-center shrink-0"
              >
                <img
                  src={siteLogoUrl}
                  className="h-full w-full object-contain"
                  alt="Dev Creative Works"
                />
              </motion.div>
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1565d8]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Dev Creative Works
                </div>
                <div className="text-base font-bold text-slate-900">Client Command App</div>
              </div>
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {noAccess ? (
                  <motion.div
                    key="no-access"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    className="text-center py-4 max-w-sm mx-auto"
                  >
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center mb-4">
                      <ShieldAlert className="h-7 w-7" />
                    </div>
                    <div className="inline-flex items-center rounded-full bg-rose-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                      No Access
                    </div>
                    <h2 className="mt-2.5 text-lg font-bold text-slate-900">Verification failed</h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      Either phone number{" "}
                      <span className="font-mono font-semibold text-slate-700">{phone}</span> or
                      invite code{" "}
                      <span className="font-mono font-semibold text-slate-700">{inviteCode}</span>{" "}
                      does not match an active portal.
                    </p>

                    <div className="mt-6 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setNoAccess(false)}
                        className="h-11 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition"
                      >
                        Try again
                      </button>
                      <a
                        href="https://wa.me/917013906671"
                        target="_blank"
                        rel="noreferrer"
                        className="h-11 w-full rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="h-4 w-4" /> Request Phone / Invite Code on
                        WhatsApp
                      </a>
                    </div>
                  </motion.div>
                ) : portals.length > 1 ? (
                  <motion.div
                    key="choose-portal"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div>
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 mb-2">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                      </div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Select your project portal
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Multiple active workspaces match your verified credentials.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {portals.map((p) => (
                        <motion.button
                          key={p.uid}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.99 }}
                          type="button"
                          onClick={() =>
                            navigate({ to: "/client-portal/$uid", params: { uid: p.uid } })
                          }
                          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-[#F7FAFF] p-3.5 text-left hover:border-blue-300 hover:bg-blue-50/60 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-12 w-12 rounded-xl bg-white border border-blue-100 p-1.5 flex items-center justify-center shrink-0">
                              {p.logo_url ? (
                                <img
                                  src={p.logo_url}
                                  alt={p.title}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <Sparkles className="h-5 w-5 text-[#1565d8]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 truncate">
                                {p.title}
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 truncate">
                                UID: {p.uid}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-[#1565d8] shrink-0" />
                        </motion.button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPortals([])}
                      className="w-full text-xs font-semibold text-slate-500 hover:text-slate-800 py-1.5"
                    >
                      Sign in with different credentials
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="login-form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubmit}
                    className="space-y-4"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#1565d8] mb-2">
                        <KeyRound className="h-3 w-3" /> Client Sign In
                      </span>
                      <h2 className="text-xl font-bold text-slate-900">
                        Access your Client Portal
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Enter both your allotted mobile number and Invite Code to continue.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="portal-phone"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        1. Phone Number
                      </label>
                      <div className="relative mt-1.5">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1565d8]" />
                        <input
                          id="portal-phone"
                          type="tel"
                          inputMode="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          autoFocus
                          required
                          className="w-full rounded-xl border border-slate-200 bg-[#F7FAFF] pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums transition focus:border-[#1565d8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="portal-invite-code"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        2. Invite Code
                      </label>
                      <div className="relative mt-1.5">
                        <Ticket className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-orange-500" />
                        <input
                          id="portal-invite-code"
                          type="text"
                          value={inviteCode}
                          onChange={(e) =>
                            setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))
                          }
                          placeholder="e.g. ERXY"
                          required
                          autoCapitalize="characters"
                          className="w-full rounded-xl border border-slate-200 bg-[#F7FAFF] pl-10 pr-4 py-3 text-sm font-mono tracking-wider uppercase text-slate-900 placeholder:text-slate-400 transition focus:border-[#1565d8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F7FAFF] px-3.5 py-2.5 cursor-pointer select-none hover:border-blue-200 transition">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => {
                            setAcceptedTerms(e.target.checked);
                            if (e.target.checked) setTermsError(false);
                          }}
                          required
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1565d8] focus:ring-blue-500 shrink-0"
                        />
                        <span className="text-xs text-slate-700 leading-relaxed">
                          I have read and agree to the{" "}
                          <Link
                            to="/client-portal/terms"
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-[#1565d8] underline hover:text-blue-700"
                          >
                            Client portal Terms &amp; Conditions
                          </Link>
                          .
                        </span>
                      </label>
                      {termsError && (
                        <p className="text-[11px] font-medium text-rose-600">
                          You must check the Terms &amp; Conditions box to continue.
                        </p>
                      )}
                    </div>

                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.99 }}
                      disabled={loading || !phone.trim() || !inviteCode.trim() || !acceptedTerms}
                      type="submit"
                      className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] text-sm font-semibold text-white shadow-xs transition hover:brightness-105 disabled:opacity-55"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Verifying Phone &amp; Invite
                          Code...
                        </>
                      ) : (
                        <>
                          Verify &amp; Open Client Portal{" "}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </motion.button>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Need your Invite Code?</span>
                      <a
                        href="https://wa.me/917013906671"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Support
                      </a>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </PortalCaptureGuard>
  );
}
