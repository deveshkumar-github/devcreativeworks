import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Logo = { id: string; name: string; logo_url: string; link: string | null };

export function LogoMarquee() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["client-logos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_logos")
        .select("*")
        .eq("status", "active")
        .order("sort_order");
      if (error) throw error;
      return data as Logo[];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("client-logos-public")
      .on("postgres_changes", { event: "*", schema: "public", table: "client_logos" }, () =>
        qc.invalidateQueries({ queryKey: ["client-logos"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const logos = data ?? [];
  if (logos.length === 0) return null;

  // Repeat the sequence enough times to always fill the viewport, even with 4 logos
  const repeats = logos.length <= 4 ? 6 : logos.length <= 8 ? 3 : 2;
  const track = Array.from({ length: repeats }, () => logos).flat();

  return (
    <section
      aria-label="Trusted by leading brands"
      className="relative py-10 sm:py-14 px-3 sm:px-6 lg:px-8 bg-[linear-gradient(180deg,#FFFFFF_0%,#EEF8FF_38%,#F3F0FF_68%,#FFFFFF_100%)] overflow-hidden"
    >
      <div className="relative mx-auto max-w-7xl rounded-[30px] sm:rounded-[40px] p-[2px] overflow-hidden shadow-[0_18px_50px_-18px_rgba(7,27,54,0.14)]">
        {/* Animated Spinning Conic Gradient Border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] aspect-square"
        >
          <div
            className="w-full h-full animate-border-spin"
            style={{
              animationDuration: "8s",
              background:
                "conic-gradient(from 0deg, #005E46 0deg, #8ADFF0 75deg, #CBD810 150deg, #4058F5 230deg, #8ADFF0 300deg, #005E46 360deg)",
            }}
          />
        </div>

        <div className="relative rounded-[28px] sm:rounded-[38px] bg-white py-9 sm:py-12 overflow-hidden">
          <div className="px-4 sm:px-6 lg:px-8 mb-8 sm:mb-10 text-center">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#005E46] mb-3">
              Our Clients
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#071B36] tracking-tight leading-tight">
              Brands &amp; businesses{" "}
              <span className="font-serif italic font-normal text-[#005E46]">
                we&apos;ve worked with.
              </span>
            </h2>
          </div>

          {/* Marquee — duplicated track for seamless loop */}
          <div
            className="group relative"
            style={{
              maskImage:
                "linear-gradient(to right, transparent 0%, #000 7%, #000 93%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, #000 7%, #000 93%, transparent 100%)",
            }}
          >
            <div className="flex w-max animate-marquee-x group-hover:[animation-play-state:paused]">
              {[0, 1].map((dup) => (
                <ul key={dup} className="flex shrink-0 items-center gap-10 sm:gap-16 px-5 sm:px-8">
                  {track.map((l, i) => (
                    <li key={`${dup}-${l.id}-${i}`} className="shrink-0">
                      {l.link ? (
                        <a
                          href={l.link}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={l.name}
                          className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#005E46] rounded-lg"
                        >
                          <LogoTile l={l} />
                        </a>
                      ) : (
                        <LogoTile l={l} />
                      )}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function LogoTile({ l }: { l: Logo }) {
  return (
    <div className="h-20 sm:h-24 flex items-center justify-center px-2">
      <img
        src={l.logo_url}
        alt={l.name}
        loading="lazy"
        decoding="async"
        className="h-14 sm:h-16 md:h-[76px] w-auto max-w-[220px] sm:max-w-[270px] object-contain transition-transform duration-300 hover:scale-105"
      />
    </div>
  );
}
