import { useEffect, useState } from "react";
import { motion } from "motion/react";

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

export function HowItWorksFlow() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % PROCESS_STEPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [paused]);

  const progressPct = ((active + 1) / PROCESS_STEPS.length) * 100;

  return (
    <div
      className="space-y-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
          How It Works
        </div>
        <span className="text-[11px] font-semibold text-[#CBD810] tabular-nums">
          Step 0{active + 1} / 03
        </span>
      </div>

      <div className="relative pl-6">
        {/* Vertical track */}
        <div
          aria-hidden="true"
          className="absolute left-[11px] top-4 bottom-4 w-[2px] rounded-full bg-white/15 overflow-hidden"
        >
          <motion.div
            animate={{ height: `${progressPct}%` }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="w-full rounded-full bg-gradient-to-b from-[#CBD810] to-[#8ADFF0]"
          />
        </div>

        <div className="space-y-2.5">
          {PROCESS_STEPS.map((item, idx) => {
            const isActive = idx === active;
            const isDone = idx < active;
            return (
              <motion.button
                key={item.step}
                type="button"
                onClick={() => setActive(idx)}
                animate={{
                  scale: isActive ? 1.01 : 1,
                }}
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
                className={`relative w-full text-left flex items-start gap-3.5 rounded-2xl border p-4 backdrop-blur-sm transition-colors ${
                  isActive
                    ? "border-[#CBD810]/60 bg-white/[0.13] shadow-[0_12px_30px_-14px_rgba(203,216,16,0.4)]"
                    : "border-white/10 bg-white/[0.06] hover:bg-white/[0.09]"
                }`}
              >
                {/* Track node dot */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[18px] top-1/2 -translate-y-1/2 h-3 w-3 rounded-full border-2 transition-all ${
                    isActive
                      ? "border-[#03563E] bg-[#CBD810] scale-125 shadow-[0_0_12px_#CBD810]"
                      : isDone
                        ? "border-[#03563E] bg-[#CBD810]/80"
                        : "border-white/30 bg-[#03563E]"
                  }`}
                />

                <span
                  className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums transition-colors ${
                    isActive ? "bg-[#CBD810] text-[#071B36]" : "bg-white/15 text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="how-it-works-pulse"
                      className="absolute inset-0 rounded-xl ring-2 ring-[#CBD810]/60 animate-ping"
                    />
                  )}
                  {item.step}
                </span>

                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white flex items-center gap-2">
                    {item.title}
                  </div>
                  <p className="mt-0.5 text-xs text-white/75 leading-relaxed">{item.desc}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
