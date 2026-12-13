import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

export function Work() {
  const qc = useQueryClient();
  const reduceMotion = !!useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<string>("All");

  const { data } = useQuery({
    queryKey: ["public-projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("status", "published")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("projects-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () =>
        qc.invalidateQueries({ queryKey: ["public-projects"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const projects = useMemo(() => data ?? [], [data]);
  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(projects.map((p) => (p.category || "").trim()).filter(Boolean)),
    );
    return unique.length > 1 ? ["All", ...unique] : [];
  }, [projects]);

  const filtered = useMemo(() => {
    if (activeCategory === "All") return projects;
    return projects.filter((p) => (p.category || "").trim() === activeCategory);
  }, [projects, activeCategory]);

  const leadProject = filtered[0] ?? null;
  const gridProjects = filtered.slice(1);

  return (
    <section
      id="work"
      className="relative py-20 sm:py-28 bg-white text-[#071B36] overflow-hidden scroll-mt-24"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-14">
          <motion.div
            initial={reduceMotion ? undefined : { opacity: 0, y: 20 }}
            whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#005E46] mb-4">
              <Sparkles className="w-3.5 h-3.5 text-[#005E46]" /> Featured work
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight text-[#071B36]">
              Real businesses.{" "}
              <span className="font-serif italic font-normal text-[#005E46]">Real results.</span>
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
              A curated selection of recent launches — brands we&apos;ve built, shipped and scaled.
            </p>
          </motion.div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              hash="contact"
              className="group inline-flex items-center gap-2 rounded-full bg-[#071B36] text-white px-5 py-3 text-sm font-semibold shadow-sm hover:bg-[#005E46] hover:-translate-y-0.5 transition-all"
            >
              Start a project
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-8 sm:mb-10">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-all ${
                    active
                      ? "bg-[#005E46] text-white shadow-xs"
                      : "bg-[#F8FAFC] border border-slate-200/90 text-slate-600 hover:border-slate-300 hover:text-[#071B36]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Lead Flagship Showcase Card */}
        {leadProject && (
          <motion.div
            initial={reduceMotion ? undefined : { opacity: 0, y: 26 }}
            whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
            className="mb-6 lg:mb-8"
          >
            <Link
              to="/projects/$slug"
              params={{ slug: leadProject.slug }}
              className="group grid grid-cols-1 lg:grid-cols-12 items-center overflow-hidden rounded-[30px] border border-slate-200/90 bg-[#F8FAFC] shadow-[0_16px_45px_-20px_rgba(7,27,54,0.12)] hover:shadow-[0_26px_65px_-20px_rgba(0,94,70,0.2)] transition-all duration-300"
            >
              {/* Left Visual Frame */}
              <div className="lg:col-span-7 p-3 sm:p-4 lg:p-5">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-slate-100">
                  {leadProject.thumbnail_url ? (
                    <img
                      src={leadProject.thumbnail_url}
                      alt={leadProject.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="h-full w-full bg-[linear-gradient(135deg,#005E46_0%,#03563E_55%,#267242_100%)] flex items-center justify-center text-white/25 font-serif italic text-8xl">
                      {leadProject.title.charAt(0)}
                    </div>
                  )}
                  <span className="absolute top-3.5 left-3.5 rounded-full bg-white/95 backdrop-blur-xs border border-black/[0.06] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#071B36] tabular-nums shadow-xs">
                    01 · Featured
                  </span>
                </div>
              </div>

              {/* Right Editorial Copy */}
              <div className="lg:col-span-5 p-6 sm:p-8 lg:pr-10 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  {leadProject.category && (
                    <span className="inline-flex items-center rounded-full bg-[#EEF8FF] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#4058F5]">
                      {leadProject.category}
                    </span>
                  )}
                  <h3 className="text-2xl sm:text-3xl font-bold text-[#071B36] tracking-tight group-hover:text-[#005E46] transition-colors">
                    {leadProject.title}
                  </h3>
                  {typeof (leadProject as { summary?: string | null }).summary === "string" &&
                    (leadProject as { summary?: string | null }).summary && (
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed line-clamp-3">
                        {(leadProject as { summary?: string | null }).summary}
                      </p>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {(leadProject.tags ?? []).slice(0, 4).map((t: string) => (
                    <span
                      key={t}
                      className="rounded-full bg-white border border-slate-200/80 px-3 py-1 text-xs font-medium text-slate-600"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#CBD810] px-5 py-2.5 text-xs sm:text-sm font-semibold text-black shadow-xs group-hover:bg-[#d7e515] transition-colors">
                    View Case Study
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        {/* Remaining Projects — Clean 2-Column Editorial Grid */}
        {gridProjects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {gridProjects.map((p, i) => (
              <motion.div
                key={p.id}
                initial={reduceMotion ? undefined : { opacity: 0, y: 24 }}
                whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.48, delay: i * 0.08 }}
                whileHover={reduceMotion ? undefined : { y: -6 }}
              >
                <Link
                  to="/projects/$slug"
                  params={{ slug: p.slug }}
                  className="group flex h-full flex-col rounded-[26px] border border-slate-200/85 bg-[#F8FAFC]/70 p-3 sm:p-4 shadow-[0_12px_32px_-16px_rgba(7,27,54,0.1)] hover:bg-white hover:shadow-[0_24px_55px_-18px_rgba(0,94,70,0.18)] transition-all duration-300"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-slate-100">
                    {p.thumbnail_url ? (
                      <img
                        src={p.thumbnail_url}
                        alt={p.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      />
                    ) : (
                      <div className="h-full w-full bg-[linear-gradient(135deg,#071B36_0%,#005E46_100%)] flex items-center justify-center text-white/25 font-serif italic text-7xl">
                        {p.title.charAt(0)}
                      </div>
                    )}

                    <span className="absolute top-3.5 left-3.5 rounded-full bg-white/95 backdrop-blur-xs border border-black/[0.06] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#071B36] tabular-nums">
                      0{i + 2}
                    </span>

                    <div className="absolute top-3.5 right-3.5 h-9 w-9 rounded-full bg-white/95 border border-black/[0.06] text-[#071B36] flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-105 group-hover:bg-[#CBD810]">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="flex-1 px-2 pt-4 pb-2 flex flex-col justify-between gap-3">
                    <div>
                      {p.category && (
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#005E46] mb-1">
                          {p.category}
                        </div>
                      )}
                      <h3 className="text-xl font-bold text-[#071B36] tracking-tight group-hover:text-[#005E46] transition-colors">
                        {p.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(p.tags ?? []).slice(0, 3).map((t: string) => (
                        <span
                          key={t}
                          className="rounded-full bg-white border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
