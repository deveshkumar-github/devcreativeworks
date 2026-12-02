import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { useSiteLogo } from "@/lib/use-site-logo";

/** Animated welcome splash displayed on first open when a portal has NEW Mode enabled. */
export function PortalWelcomeSplash({
  businessName,
  logoUrl,
  onDone,
}: {
  businessName: string;
  logoUrl?: string | null;
  onDone: () => void;
}) {
  const siteLogoUrl = useSiteLogo();
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setPct(100);
      const t = window.setTimeout(onDone, 450);
      return () => window.clearTimeout(t);
    }

    const durationMs = 6000;
    const holdAtFullMs = 450;
    let rafId = 0;
    let holdTimer: number | null = null;
    const start = performance.now();

    const frame = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const nextPct = Math.min(100, Math.round(progress * 100));
      setPct(nextPct);

      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        setPct(100);
        holdTimer = window.setTimeout(onDone, holdAtFullMs);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer !== null) window.clearTimeout(holdTimer);
    };
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
      className="portal-shell fixed inset-0 z-[70] flex items-center justify-center bg-[#F7FAFF] px-4 overflow-hidden"
    >
      {/* Subtle Ambient Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-orange-400/15 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12, scale: 0.98 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-blue-200/80 bg-white/95 backdrop-blur-md shadow-xl"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />

        <div className="px-6 py-8 sm:px-9 sm:py-10 text-center">
          {/* Client Logo */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.12, duration: 0.45, ease: "easeOut" }}
            className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-blue-100 bg-[#F7FAFF] p-2.5 shadow-xs"
          >
            {logoUrl ? (
              <img src={logoUrl} alt={businessName} className="h-full w-full object-contain" />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#1565d8] to-[#f97316] text-white">
                <Sparkles className="h-8 w-8" />
              </div>
            )}
          </motion.div>

          {/* Welcome Business Name */}
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.45 }}
            className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
          >
            Welcome{" "}
            <span className="bg-gradient-to-r from-[#1565d8] to-[#2563eb] bg-clip-text text-transparent">
              {businessName}
            </span>
          </motion.h1>

          {/* Divider */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.35, duration: 0.45 }}
            className="mx-auto my-4 h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-blue-300 to-transparent"
          />

          {/* Dev Creative Works Branding */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.42, duration: 0.45 }}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-blue-100 bg-[#F7FAFF] px-3.5 py-1.5"
          >
            <img src={siteLogoUrl} alt="Dev Creative Works" className="h-4 w-4 object-contain" />
            <span className="text-xs font-bold tracking-wide text-slate-800">
              Dev Creative Works
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-[#1565d8]" />
          </motion.div>

          {/* Progress Bar */}
          <div className="mt-8 space-y-2.5 text-left">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">Opening Client Portal</span>
              <span className="font-mono font-bold text-[#1565d8] tabular-nums">{pct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-blue-100 bg-blue-50/80 p-0.5">
              <div
                style={{ width: `${pct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]"
              />
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
