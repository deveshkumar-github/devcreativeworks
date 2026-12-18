import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

type ProjectItem = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  summary?: string | null;
  thumbnail_url: string | null;
  tags: string[] | null;
};

export function ReferralProjectsShowcase() {
  const qc = useQueryClient();
  const [mobileIndex, setMobileIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const { data } = useQuery({
    queryKey: ["public-projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("status", "published")
        .order("sort_order");
      if (error) throw error;
      return data as ProjectItem[];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("projects-public-refer")
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () =>
        qc.invalidateQueries({ queryKey: ["public-projects"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const items = data ?? [];
  const safeMobileIndex = items.length > 0 ? mobileIndex % items.length : 0;

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const id = window.setInterval(() => {
      setMobileIndex((prev) => (prev + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  const marqueeItems =
    items.length >= 3 ? [...items, ...items, ...items] : [...items, ...items, ...items, ...items];

  const stackIndices = [0, 1, 2]
    .filter((offset) => offset < items.length)
    .map((offset) => ({
      offset,
      item: items[(safeMobileIndex + offset) % items.length],
    }));

  return (
    <section className="mx-3 sm:mx-6 my-8 rounded-[32px] sm:rounded-[40px] border border-slate-200/80 bg-white py-14 sm:py-20 overflow-hidden shadow-[0_12px_40px_-24px_rgba(7,27,54,0.12)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#005E46]/15 bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#005E46] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-[#005E46]" />
              Our Projects
            </div>
            <h2 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#071B36]">
              Real businesses.{" "}
              <span className="font-serif italic font-normal text-[#005E46]">Real results.</span>
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-sm">
            A curated selection of recent launches — brands we&apos;ve built, shipped, and scaled.
          </p>
        </div>
      </div>

      {/* Desktop: Smooth Horizontal Marquee */}
      <div className="hidden md:block relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
        <motion.div
          className="flex w-max gap-5"
          animate={{ x: ["0%", "-33.333%"] }}
          transition={{ duration: 42, repeat: Infinity, ease: "linear" }}
        >
          {marqueeItems.map((p, idx) => (
            <Link
              key={`${p.id}-${idx}`}
              to="/projects/$slug"
              params={{ slug: p.slug }}
              className="group w-[350px] lg:w-[380px] shrink-0 overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-2xs hover:shadow-[0_20px_45px_-20px_rgba(0,94,70,0.22)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="p-3 pb-0">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-slate-100">
                  {p.thumbnail_url ? (
                    <img
                      src={p.thumbnail_url}
                      alt={p.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-[linear-gradient(135deg,#005E46_0%,#03563E_55%,#267242_100%)] flex items-center justify-center text-white/30 font-serif italic text-6xl">
                      {p.title.charAt(0)}
                    </div>
                  )}
                  {p.category && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005E46] shadow-2xs">
                      {p.category}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-bold tracking-tight text-[#071B36] group-hover:text-[#005E46] transition-colors line-clamp-1">
                    {p.title}
                  </h3>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#005E46] transition-colors" />
                </div>
                {p.summary && (
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {p.summary}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </motion.div>
      </div>

      {/* Mobile: Stacked Card Deck (one on top, others behind with blur, one after one) */}
      <div
        className="md:hidden px-4"
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div className="relative mx-auto max-w-sm h-[370px]">
          <AnimatePresence initial={false} mode="popLayout">
            {stackIndices
              .slice()
              .reverse()
              .map(({ offset, item }) => {
                const isFront = offset === 0;
                const yOffset = offset * 18;
                const scale = 1 - offset * 0.055;
                const opacity = isFront ? 1 : offset === 1 ? 0.78 : 0.52;
                const blurClass =
                  offset === 0 ? "blur-0" : offset === 1 ? "blur-[2px]" : "blur-[4px]";
                const zIndex = 30 - offset * 10;

                return (
                  <motion.div
                    key={item.id}
                    style={{ zIndex }}
                    initial={{ scale: 0.92, y: 28, opacity: 0 }}
                    animate={{
                      scale,
                      y: yOffset,
                      opacity,
                    }}
                    exit={{ x: -240, opacity: 0, scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    className={`absolute inset-x-0 top-0 overflow-hidden rounded-[26px] border border-slate-200/90 bg-white shadow-[0_20px_48px_-16px_rgba(7,27,54,0.18)] ${blurClass} ${
                      isFront ? "pointer-events-auto" : "pointer-events-none select-none"
                    }`}
                  >
                    <Link
                      to="/projects/$slug"
                      params={{ slug: item.slug }}
                      className="block"
                      tabIndex={isFront ? 0 : -1}
                    >
                      <div className="p-3 pb-0">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-slate-100">
                          {item.thumbnail_url ? (
                            <img
                              src={item.thumbnail_url}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full bg-[linear-gradient(135deg,#005E46_0%,#03563E_55%,#267242_100%)] flex items-center justify-center text-white/30 font-serif italic text-6xl">
                              {item.title.charAt(0)}
                            </div>
                          )}
                          {item.category && (
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005E46] shadow-2xs">
                              {item.category}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-lg font-bold tracking-tight text-[#071B36] line-clamp-1">
                            {item.title}
                          </h3>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#005E46]" />
                        </div>
                        {item.summary && (
                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {item.summary}
                          </p>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </div>

        {/* Mobile Controls */}
        {items.length > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setMobileIndex((prev) => (prev - 1 + items.length) % items.length)}
              aria-label="Previous project"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#071B36] shadow-2xs active:scale-95 transition"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold tabular-nums text-slate-500">
              {String(safeMobileIndex + 1).padStart(2, "0")} /{" "}
              {String(items.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => setMobileIndex((prev) => (prev + 1) % items.length)}
              aria-label="Next project"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#071B36] shadow-2xs active:scale-95 transition"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
