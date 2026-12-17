import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, ArrowRight, Quote, Sparkles, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

type TestimonialItem = {
  id: string;
  name: string;
  business: string | null;
  quote: string;
  rating: number | null;
};

const CARD_TONES = [
  "bg-white border-slate-200/80",
  "bg-[#EEF8FF]/80 border-blue-200/60",
  "bg-[#F5F0E5]/85 border-amber-200/60",
];

export function Testimonials() {
  const qc = useQueryClient();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const { data } = useQuery({
    queryKey: ["public-testimonials"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .eq("status", "active")
        .order("sort_order");
      if (error) throw error;
      return data as TestimonialItem[];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("testimonials-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "testimonials" }, () =>
        qc.invalidateQueries({ queryKey: ["public-testimonials"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const items = data ?? [];
  const safeIndex = items.length > 0 ? activeIndex % items.length : 0;
  const featured = items[safeIndex] ?? null;

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [paused, items.length]);

  const goPrev = () => {
    if (items.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const goNext = () => {
    if (items.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % items.length);
  };

  return (
    <section
      id="testimonials"
      className="mx-3 sm:mx-6 my-8 overflow-hidden rounded-[32px] sm:rounded-[40px] border border-slate-200/80 bg-[#F7F9F8] py-16 sm:py-24 relative"
    >
      {/* Subtle atmospheric accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#005E46]/8 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#CBD810]/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Editorial Header + Spotlight Split */}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end mb-12 sm:mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 space-y-4"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#005E46]/15 bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#005E46] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#CBD810] animate-pulse" />
              Client Voices
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-[#071B36] leading-[1.08]">
              Trusted by founders,{" "}
              <span className="font-serif italic font-normal text-[#005E46]">
                schools &amp; brands.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
              Real stories from growing businesses, institutions, and creators who partnered with
              Dev Creative Works to elevate their digital presence.
            </p>

            {items.length > 0 && (
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous testimonial"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#071B36] shadow-2xs transition hover:border-[#005E46] hover:bg-[#005E46] hover:text-white active:scale-95"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next testimonial"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#071B36] shadow-2xs transition hover:border-[#005E46] hover:bg-[#005E46] hover:text-white active:scale-95"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
                <span className="ml-1 text-xs font-semibold tabular-nums text-slate-500">
                  {String(safeIndex + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                </span>
              </div>
            )}
          </motion.div>

          {/* Featured Spotlight Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="lg:col-span-7"
          >
            {featured ? (
              <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#03563E_0%,#005E46_60%,#267242_100%)] p-7 sm:p-10 text-white shadow-[0_24px_60px_-20px_rgba(0,94,70,0.45)]">
                <Quote className="absolute top-6 right-7 h-14 w-14 text-white/10" />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={featured.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="relative z-10"
                  >
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: featured.rating || 5 }).map((_, j) => (
                          <Star key={j} className="h-4 w-4 fill-[#CBD810] text-[#CBD810]" />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#CBD810] backdrop-blur-sm">
                        <Sparkles className="h-3 w-3" />
                        Featured Story
                      </span>
                    </div>

                    <blockquote className="font-serif italic text-2xl sm:text-[1.75rem] leading-[1.35] text-white/95">
                      &ldquo;{featured.quote}&rdquo;
                    </blockquote>

                    <div className="mt-7 flex items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#CBD810] text-[#071B36] font-bold text-base shadow-sm">
                        {featured.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-white text-sm sm:text-base">
                          {featured.name}
                        </div>
                        {featured.business && (
                          <div className="text-xs text-white/75">{featured.business}</div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Auto-advance progress bar */}
                {items.length > 1 && (
                  <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-white/15">
                    <motion.div
                      key={`${featured.id}-${paused ? "paused" : "play"}`}
                      initial={{ width: "0%" }}
                      animate={{ width: paused ? "0%" : "100%" }}
                      transition={{ duration: paused ? 0 : 6, ease: "linear" }}
                      className="h-full rounded-full bg-[#CBD810]"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-[28px] border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Client stories coming soon.
              </div>
            )}
          </motion.div>
        </div>

        {/* Smoothly Moving Bottom Marquee */}
        {items.length > 0 && (
          <div className="relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
            <motion.div
              className="flex w-max gap-5"
              animate={{ x: ["0%", "-33.333%"] }}
              transition={{ duration: 42, repeat: Infinity, ease: "linear" }}
            >
              {[...items, ...items, ...items].map((t, i) => {
                const realIdx = i % items.length;
                const tone = CARD_TONES[realIdx % CARD_TONES.length];
                return (
                  <button
                    key={`${t.id}-${i}`}
                    type="button"
                    onClick={() => setActiveIndex(realIdx)}
                    className={`group w-[340px] sm:w-[380px] shrink-0 text-left rounded-2xl border p-6 transition-all relative overflow-hidden ${tone} hover:-translate-y-1 hover:shadow-md`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex gap-1">
                        {Array.from({ length: t.rating || 5 }).map((_, j) => (
                          <Star key={j} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-400 group-hover:text-[#005E46] transition-colors">
                        {String(realIdx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed line-clamp-3 mb-5">
                      &ldquo;{t.quote}&rdquo;
                    </p>

                    <div className="flex items-center gap-3 pt-2 border-t border-slate-200/60">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors bg-slate-900/5 text-[#071B36] group-hover:bg-[#005E46] group-hover:text-white">
                        {t.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#071B36] text-sm truncate">
                          {t.name}
                        </div>
                        {t.business && (
                          <div className="text-xs text-slate-500 truncate">{t.business}</div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </motion.div>
          </div>
        )}
      </div>
    </section>
  );
}
