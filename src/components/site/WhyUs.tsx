import { motion } from "motion/react";
import { ArrowRight, BadgeDollarSign, Lightbulb, Sparkles, Target, Users, Zap } from "lucide-react";

const ITEMS = [
  {
    num: "01",
    icon: Target,
    tag: "Custom Crafted",
    title: "Impact-Driven Solutions",
    body: "Every website, brand system, and product we build is tailored to drive measurable business growth — never cookie-cutter templates.",
    featured: true,
    tone: "bg-[linear-gradient(135deg,#03563E_0%,#005E46_65%,#267242_100%)] text-white border-transparent",
  },
  {
    num: "02",
    icon: Zap,
    tag: "Days, Not Months",
    title: "Fast & Reliable Delivery",
    body: "Structured sprints and rapid iteration cycles mean you launch in days or weeks instead of waiting half a year.",
    featured: false,
    tone: "bg-white text-[#071B36] border-slate-200/80",
  },
  {
    num: "03",
    icon: BadgeDollarSign,
    tag: "Zero Hidden Fees",
    title: "Transparent & Fair Pricing",
    body: "Clear milestone-based pricing with full visibility in your Client Portal from kickoff to final launch.",
    featured: false,
    tone: "bg-[#EEF8FF]/85 text-[#071B36] border-blue-200/60",
  },
  {
    num: "04",
    icon: Lightbulb,
    tag: "Tech + Design",
    title: "Expert Problem Solvers",
    body: "We combine modern engineering, UI/UX craft, and AI automation to solve complex business bottlenecks.",
    featured: false,
    tone: "bg-[#F5F0E5]/85 text-[#071B36] border-amber-200/60",
  },
  {
    num: "05",
    icon: Users,
    tag: "Live Portal Sync",
    title: "Seamless Collaboration",
    body: "Track progress, review deliverables, join strategy calls, and approve milestones in one unified workspace.",
    featured: false,
    tone: "bg-white text-[#071B36] border-slate-200/80",
  },
  {
    num: "06",
    icon: Sparkles,
    tag: "Senior-Led",
    title: "Direct Access to Top Talent",
    body: "Work directly with experienced designers and engineers — no middlemen, no agency fluff.",
    featured: false,
    tone: "bg-white text-[#071B36] border-slate-200/80",
  },
];

export function WhyUs() {
  return (
    <section
      id="solutions"
      className="relative mx-3 sm:mx-6 my-8 overflow-hidden rounded-[32px] sm:rounded-[40px] border border-slate-200/80 bg-[#F7F9F8] py-16 sm:py-24 scroll-mt-24"
    >
      {/* Subtle atmospheric glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#005E46]/8 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#CBD810]/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Editorial Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 sm:mb-14"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#005E46]/15 bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#005E46] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#CBD810] animate-pulse" />
              Why Partner With Us
            </div>

            <h2 className="mt-5 text-3xl sm:text-4xl lg:text-[2.9rem] font-bold tracking-tight text-[#071B36] leading-[1.08]">
              Why Choose{" "}
              <span className="font-serif italic font-normal text-[#005E46]">
                Dev Creative Works?
              </span>
            </h2>

            <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              Discover the advantages of partnering with a creative technology studio built for
              speed, clarity, and lasting business impact.
            </p>
          </div>

          <a
            href="/#book"
            className="group inline-flex h-11 items-center gap-2 self-start lg:self-auto rounded-full bg-[#071B36] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#005E46] active:scale-95"
          >
            Book a Free Strategy Call
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </a>
        </motion.div>

        {/* Bento Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.num}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                whileHover={{ y: -5 }}
                className={`group relative overflow-hidden rounded-[26px] border p-7 transition-shadow hover:shadow-[0_20px_45px_-20px_rgba(7,27,54,0.16)] ${item.tone}`}
              >
                {/* Top row: Icon + Tag + Number */}
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${
                        item.featured
                          ? "bg-[#CBD810] text-[#071B36]"
                          : "bg-[#005E46]/10 text-[#005E46] group-hover:bg-[#005E46] group-hover:text-white"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.featured
                          ? "bg-white/15 text-[#CBD810]"
                          : "bg-slate-900/5 text-slate-600"
                      }`}
                    >
                      {item.tag}
                    </span>
                  </div>

                  <span
                    className={`text-xs font-bold tabular-nums ${
                      item.featured ? "text-white/50" : "text-slate-400"
                    }`}
                  >
                    {item.num}
                  </span>
                </div>

                {/* Title & Body */}
                <h3
                  className={`text-xl font-bold tracking-tight ${
                    item.featured ? "text-white" : "text-[#071B36]"
                  }`}
                >
                  {item.title}
                </h3>

                <p
                  className={`mt-2.5 text-sm leading-relaxed ${
                    item.featured ? "text-white/80" : "text-slate-600"
                  }`}
                >
                  {item.body}
                </p>

                {/* Bottom subtle accent bar */}
                <div className="mt-6 h-0.5 w-10 rounded-full bg-[#CBD810] transition-all duration-300 group-hover:w-20" />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
