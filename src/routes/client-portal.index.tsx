import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "motion/react";
import { clientPortalLogin } from "@/lib/payments.functions";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import logoAsset from "@/assets/dev-logo.png.asset.json";

export const Route = createFileRoute("/client-portal/")({
  head: () => ({
    meta: [
      { title: "Client Portal Login — Dev Creative Works" },
      {
        name: "description",
        content: "Sign in with your allotted phone number to access your project portal.",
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
  const navigate = useNavigate();
  const login = useServerFn(clientPortalLogin);

  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [noAccess, setNoAccess] = useState(false);
  const [portals, setPortals] = useState<MatchedPortal[]>([]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    setNoAccess(false);
    setPortals([]);

    try {
      const res = await login({ data: { phone } });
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
    <div className="portal-shell min-h-screen relative overflow-hidden bg-[#F7FAFF] flex flex-col items-center justify-center px-4 py-12">
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:text-[#1565d8] hover:border-blue-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to website
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />
          <div className="p-7 sm:p-8">
            <div className="flex items-center gap-3.5 mb-6">
              <motion.div
                whileHover={{ scale: 1.08, rotate: -4 }}
                className="h-12 w-12 rounded-2xl border border-blue-100 bg-white p-2 shadow-xs flex items-center justify-center shrink-0"
              >
                <img
                  src={logoAsset.url}
                  className="h-full w-full object-contain"
                  alt="Dev Creative Works"
                />
              </motion.div>
              <div>
                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1565d8]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Secure Client Access
                </div>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">
                  Dev Creative Works
                </h1>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {noAccess ? (
                <motion.div
                  key="no-access"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="text-center py-2"
                >
                  <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center mb-4">
                    <ShieldAlert className="h-7 w-7" />
                  </div>
                  <div className="inline-flex items-center rounded-full bg-rose-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                    No Access
                  </div>
                  <h2 className="mt-2.5 text-lg font-semibold text-slate-900">
                    Phone number not authorized
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    The number <span className="font-mono font-medium text-slate-700">{phone}</span>{" "}
                    is not allotted to any active client portal. Please check your number or contact
                    our team.
                  </p>

                  <div className="mt-6 space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNoAccess(false);
                        setPhone("");
                      }}
                      className="h-10 w-full rounded-xl bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 transition"
                    >
                      Try another phone number
                    </button>
                    <a
                      href="https://wa.me/917013906671"
                      target="_blank"
                      rel="noreferrer"
                      className="h-10 w-full rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="h-4 w-4" /> Request access on WhatsApp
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
                    <h2 className="text-base font-semibold text-slate-900">
                      Select your project portal
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Multiple portals are allotted to your phone number.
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
                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-left hover:border-blue-300 hover:bg-sky-50/50 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-11 w-11 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0">
                            {p.logo_url ? (
                              <img
                                src={p.logo_url}
                                alt={p.title}
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <Sparkles className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 truncate">
                              {p.title}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 truncate">
                              ID: {p.uid}
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                      </motion.button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPortals([])}
                    className="w-full text-xs font-medium text-slate-500 hover:text-slate-800 py-1"
                  >
                    Use a different phone number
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
                    <h2 className="text-base font-semibold text-slate-900">
                      Sign in to Client Portal
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Enter your registered phone number to open your project workspace.
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700">Phone number</label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        autoFocus
                        required
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    disabled={loading}
                    type="submit"
                    className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] text-sm font-semibold text-white shadow-xs transition hover:brightness-105 disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Checking access...
                      </>
                    ) : (
                      <>
                        Open Client Portal{" "}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
