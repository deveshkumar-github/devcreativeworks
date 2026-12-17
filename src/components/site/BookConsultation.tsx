import { useEffect } from "react";
import { Calendar, CheckCircle2, Clock, Sparkles, Video } from "lucide-react";
import { motion } from "motion/react";

type CalApi = ((...args: unknown[]) => void) & {
  loaded?: boolean;
  ns?: Record<string, CalApi>;
  q?: unknown[];
  config?: { forwardQueryParams?: boolean };
};

declare global {
  interface Window {
    Cal?: CalApi;
  }
}

const HIGHLIGHTS = [
  { icon: Video, label: "30-Min Video / Google Meet" },
  { icon: Sparkles, label: "Scope, Timeline & Pricing" },
  { icon: CheckCircle2, label: "Zero Obligation" },
];

export function BookConsultation() {
  useEffect(() => {
    (function (C: Window, A: string, L: string) {
      const p = function (a: CalApi, ar: unknown[]) {
        a.q = a.q || [];
        a.q.push(ar);
      };
      const d = C.document;
      C.Cal =
        C.Cal ||
        function (...ar: unknown[]) {
          const cal = C.Cal!;
          if (!cal.loaded) {
            cal.ns = {};
            cal.q = cal.q || [];
            d.head.appendChild(d.createElement("script")).src = A;
            cal.loaded = true;
          }
          if (ar[0] === L) {
            const api: CalApi = function (...apiArgs: unknown[]) {
              p(api, apiArgs);
            };
            const namespace = ar[1];
            api.q = api.q || [];
            if (typeof namespace === "string") {
              cal.ns = cal.ns || {};
              cal.ns[namespace] = cal.ns[namespace] || api;
              p(cal.ns[namespace], ar);
              p(cal, ["initNamespace", namespace]);
            } else p(cal, ar);
            return;
          }
          p(cal, ar);
        };
    })(window, "https://app.cal.com/embed/embed.js", "init");

    window.Cal!("init", "30min", { origin: "https://app.cal.com" });
    window.Cal!.config = window.Cal!.config || {};
    window.Cal!.config.forwardQueryParams = true;
    window.Cal!.ns!["30min"]("inline", {
      elementOrSelector: "#my-cal-inline-30min",
      config: { layout: "month_view", useSlotsViewOnSmallScreen: "true" },
      calLink: "devesh-kumar-b6y66h/30min",
    });
    window.Cal!.ns!["30min"]("ui", {
      hideEventTypeDetails: false,
      layout: "month_view",
      theme: "light",
      styles: { branding: { brandColor: "#005E46" } },
    });
  }, []);

  return (
    <section
      id="book"
      className="relative mx-3 sm:mx-6 my-8 overflow-hidden rounded-[32px] sm:rounded-[40px] border border-slate-200/80 bg-[#F7F9F8] py-16 sm:py-24"
    >
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#005E46]/8 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#CBD810]/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="max-w-2xl mb-10 sm:mb-12 text-center mx-auto"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#005E46]/15 bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#005E46] shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-[#CBD810] animate-pulse" />
            Live Scheduling · Cal.com
          </div>

          <h2 className="mt-5 text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-[#071B36] leading-[1.08]">
            Let&apos;s talk about{" "}
            <span className="font-serif italic font-normal text-[#005E46]">your project.</span>
          </h2>

          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
            Pick a slot that fits your schedule — 30 minutes to map out your website, brand, or
            digital product.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs"
                >
                  <Icon className="h-3.5 w-3.5 text-[#005E46]" />
                  {item.label}
                </span>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="rounded-[28px] border border-slate-200/90 bg-white shadow-[0_24px_60px_-24px_rgba(7,27,54,0.12)] overflow-hidden"
        >
          {/* Sleek top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#005E46] text-white">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-[#071B36]">
                  Dev Creative Works · Discovery Call
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> 30 Minutes · Instant Confirmation
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-[#005E46] ring-1 ring-inset ring-emerald-200/80">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Slots Available
            </span>
          </div>

          <div className="p-2 sm:p-4">
            <div
              id="my-cal-inline-30min"
              style={{ width: "100%", height: "700px", overflow: "auto" }}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
