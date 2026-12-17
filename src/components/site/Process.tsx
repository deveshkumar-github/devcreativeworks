import { useEffect, useState } from "react";
import { CheckCircle2, Code2, PenTool, Rocket, Search, TrendingUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

const STEPS = [
  {
    num: "01",
    icon: Search,
    title: "Discover",
    duration: "Week 1",
    headline: "Deep clarity before a single pixel is drawn.",
    body: "We study your business model, audience, and competitors to define a sharp digital roadmap and project brief.",
    deliverables: ["Business & Brand Audit", "Competitor Mapping", "Project Scope & Timeline"],
  },
  {
    num: "02",
    icon: PenTool,
    title: "Design",
    duration: "Week 2",
    headline: "Editorial aesthetics engineered for trust.",
    body: "We craft moodboards, typography systems, and interactive UI/UX prototypes tailored to convert visitors into customers.",
    deliverables: ["Visual Identity & Palette", "Interactive Wireframes", "High-Fidelity UI Design"],
  },
  {
    num: "03",
    icon: Code2,
    title: "Develop",
    duration: "Week 3–4",
    headline: "Fast, scalable, production-grade engineering.",
    body: "Clean modern code, responsive layouts, animations, and seamless CMS or portal integrations built for speed.",
    deliverables: ["Responsive Frontend", "Database & API Setup", "Speed & SEO Optimization"],
  },
  {
    num: "04",
    icon: Rocket,
    title: "Launch",
    duration: "Week 5",
    headline: "Thoroughly tested and shipped with confidence.",
    body: "End-to-end QA across mobile and desktop, domain & SSL configuration, and a smooth production handover.",
    deliverables: ["Cross-Device QA", "Domain & SSL Setup", "Team Walkthrough"],
  },
  {
    num: "05",
    icon: TrendingUp,
    title: "Grow",
    duration: "Ongoing",
    headline: "Continuous iteration as your brand scales.",
    body: "Ongoing support, feature updates, performance monitoring, and conversion improvements as your business grows.",
    deliverables: ["Priority Support", "Conversion Updates", "Feature Expansion"],
  },
];

export function Process() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [paused]);

  const current = STEPS[active];
  const CurrentIcon = current.icon;

  return (
    <section
      id="process"
      className="relative mx-3 sm:mx-6 my-8 overflow-hidden rounded-[32px] sm:rounded-[40px] border border-slate-200/80 bg-white py-16 sm:py-24"
    >
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#005E46]/6 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#CBD810]/12 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="max-w-2xl mb-12 sm:mb-14 mx-auto text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#005E46]/15 bg-[#F7F9F8] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#005E46]">
            <span className="h-2 w-2 rounded-full bg-[#CBD810] animate-pulse" />
            Our Process
          </div>

          <h2 className="mt-5 text-3xl sm:text-4xl lg:text-[2.9rem] font-bold tracking-tight text-[#071B36] leading-[1.08]">
            From idea to{" "}
            <span className="font-serif italic font-normal text-[#005E46]">
              measurable growth.
            </span>
          </h2>

          <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed">
            A structured five-stage journey engineered for speed, transparency, and lasting results.
          </p>
        </motion.div>

        {/* Interactive Stage Spotlight */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="mb-8 overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#03563E_0%,#005E46_60%,#267242_100%)] p-7 sm:p-10 text-white shadow-[0_24px_60px_-22px_rgba(0,94,70,0.45)]"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current.num}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="grid gap-8 lg:grid-cols-12 lg:items-center"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#CBD810] text-[#071B36] shadow-sm">
                    <CurrentIcon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-[#CBD810] tabular-nums">
                    Stage {current.num} · {current.duration}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {current.title}:{" "}
                  <span className="font-serif italic font-normal text-[#CBD810]">
                    {current.headline}
                  </span>
                </h3>

                <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl">
                  {current.body}
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-5 backdrop-blur-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#CBD810] mb-3">
                    Key Deliverables
                  </div>
                  <ul className="space-y-2.5">
                    {current.deliverables.map((deliv) => (
                      <li key={deliv} className="flex items-center gap-2.5 text-sm text-white/90">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CBD810]" />
                        <span>{deliv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Auto-advance progress bar */}
          <div className="mt-7 h-1 w-full overflow-hidden rounded-full bg-white/15">
            <motion.div
              key={`${current.num}-${paused ? "paused" : "play"}`}
              initial={{ width: "0%" }}
              animate={{ width: paused ? "0%" : "100%" }}
              transition={{ duration: paused ? 0 : 5, ease: "linear" }}
              className="h-full rounded-full bg-[#CBD810]"
            />
          </div>
        </div>

        {/* 5 Interactive Step Cards */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i === active;
            return (
              <motion.button
                key={s.num}
                type="button"
                onClick={() => setActive(i)}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                whileHover={{ y: -4 }}
                className={`group text-left rounded-2xl border p-5 transition-all relative overflow-hidden ${
                  isActive
                    ? "border-[#005E46] bg-[#EEF8FF]/70 ring-1 ring-[#005E46] shadow-md"
                    : "border-slate-200/80 bg-[#F7F9F8] hover:bg-white hover:shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                      isActive
                        ? "bg-[#005E46] text-white"
                        : "bg-white text-[#005E46] border border-slate-200/80 group-hover:bg-[#005E46] group-hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 tabular-nums">
                    {s.num}
                  </span>
                </div>

                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#005E46]">
                  {s.duration}
                </div>
                <h4 className="mt-1 text-base font-bold text-[#071B36]">{s.title}</h4>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {s.body}
                </p>

                <div
                  className={`mt-4 h-0.5 rounded-full transition-all duration-300 ${
                    isActive ? "w-full bg-[#005E46]" : "w-8 bg-[#CBD810] group-hover:w-14"
                  }`}
                />
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}