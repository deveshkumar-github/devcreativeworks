import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  DEFAULT_STACKING_SECTIONS,
  getPublishedStackingSections,
  type StackingFeatureSection,
} from "@/lib/stacking-sections.functions";

function getContrastText(hexColor: string): string {
  const clean = hexColor.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return "#FFFFFF";
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return "#FFFFFF";
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#071B36" : "#FFFFFF";
}

function hexToRgba(hexColor: string, alpha: number): string {
  const clean = hexColor.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return `rgba(64, 88, 245, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return `rgba(64, 88, 245, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function renderHighlightedHeading(heading: string, highlight: string, accentColor: string) {
  const trimmedHighlight = highlight.trim();
  if (!trimmedHighlight) return heading;

  const idx = heading.toLowerCase().indexOf(trimmedHighlight.toLowerCase());
  if (idx === -1) {
    return (
      <>
        {heading}{" "}
        <span style={{ color: accentColor }} className="inline">
          {trimmedHighlight}
        </span>
      </>
    );
  }

  const before = heading.slice(0, idx);
  const match = heading.slice(idx, idx + trimmedHighlight.length);
  const after = heading.slice(idx + trimmedHighlight.length);

  return (
    <>
      {before}
      <span style={{ color: accentColor }}>{match}</span>
      {after}
    </>
  );
}

function CardVisualFallback({ card }: { card: StackingFeatureSection }) {
  return (
    <div
      className="relative w-full aspect-[4/3] rounded-2xl sm:rounded-3xl overflow-hidden flex items-center justify-center p-6 sm:p-10"
      style={{
        background: `linear-gradient(135deg, ${hexToRgba(card.accent_color, 0.14)} 0%, rgba(255,255,255,0.88) 100%)`,
        border: `1px solid ${hexToRgba(card.accent_color, 0.2)}`,
      }}
    >
      <div
        className="absolute -top-10 -right-10 h-44 w-44 rounded-full blur-2xl opacity-60"
        style={{ backgroundColor: hexToRgba(card.accent_color, 0.24) }}
      />
      <div className="relative w-full max-w-sm rounded-2xl bg-white/95 border border-black/5 shadow-[0_24px_60px_-15px_rgba(7,27,54,0.18)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: hexToRgba(card.accent_color, 0.12),
              color: card.accent_color,
            }}
          >
            <Sparkles className="h-3 w-3" /> {card.category || "Feature"}
          </span>
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: card.accent_color }}
          />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-4/5 rounded-full bg-slate-900/12" />
          <div className="h-2.5 w-3/5 rounded-full bg-slate-900/8" />
        </div>
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div
            className="col-span-2 h-20 rounded-xl p-3 flex flex-col justify-between"
            style={{ backgroundColor: hexToRgba(card.accent_color, 0.1) }}
          >
            <div className="h-2 w-10 rounded-full" style={{ backgroundColor: card.accent_color }} />
            <div className="text-lg font-bold" style={{ color: card.text_color || "#071B36" }}>
              {card.achievement || "DCW"}
            </div>
          </div>
          <div className="h-20 rounded-xl bg-slate-100/90 p-2.5 flex items-end gap-1">
            <span
              className="w-1/3 h-[45%] rounded-t"
              style={{ backgroundColor: hexToRgba(card.accent_color, 0.4) }}
            />
            <span
              className="w-1/3 h-[70%] rounded-t"
              style={{ backgroundColor: hexToRgba(card.accent_color, 0.7) }}
            />
            <span
              className="w-1/3 h-full rounded-t"
              style={{ backgroundColor: card.accent_color }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StackingFeatureCardsView({
  sections,
  previewDevice,
  stickyTopBase = 88,
}: {
  sections: StackingFeatureSection[];
  previewDevice?: "desktop" | "tablet" | "mobile";
  stickyTopBase?: number;
}) {
  const [canStick, setCanStick] = useState(true);

  useEffect(() => {
    if (previewDevice) {
      setCanStick(true);
      return;
    }
    const update = () => {
      setCanStick(window.innerHeight >= 600);
    };
    update();
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, [previewDevice]);

  const visibleCards = sections.filter((s) => s.is_visible);
  if (visibleCards.length === 0) return null;

  const isMobilePreview = previewDevice === "mobile";
  const isTabletPreview = previewDevice === "tablet";

  return (
    <div
      className={
        previewDevice ? "w-full px-3 sm:px-5 py-6" : "mx-auto max-w-[1500px] px-3 sm:px-6 lg:px-8"
      }
    >
      {visibleCards.map((card, idx) => {
        const isLast = idx === visibleCards.length - 1;
        const stepOffset = isMobilePreview ? 10 : isTabletPreview ? 14 : 18;
        const primaryText = getContrastText(card.accent_color || "#4058F5");
        const imageFirstOnDesktop = card.image_position === "left";

        return (
          <div
            key={card.id || idx}
            style={
              canStick
                ? {
                    position: "sticky",
                    top: `${stickyTopBase + idx * stepOffset}px`,
                    zIndex: idx + 1,
                  }
                : { position: "relative", zIndex: idx + 1 }
            }
            className={isLast ? "mb-0" : isMobilePreview ? "mb-8" : "mb-10 sm:mb-16 lg:mb-24"}
          >
            <article
              style={{
                backgroundColor: card.background_color || "#EEF8FF",
                color: card.text_color || "#071B36",
              }}
              className={`border border-black/[0.06] shadow-[0_-10px_35px_-14px_rgba(7,27,54,0.12),0_26px_65px_-20px_rgba(7,27,54,0.18)] transition-shadow duration-300 ${
                isMobilePreview
                  ? "rounded-[24px] p-5"
                  : isTabletPreview
                    ? "rounded-[32px] p-7"
                    : "rounded-[24px] sm:rounded-[34px] lg:rounded-[42px] p-6 sm:p-10 lg:p-14 xl:p-16"
              }`}
            >
              <div
                className={
                  isMobilePreview
                    ? "grid grid-cols-1 gap-6 items-center"
                    : isTabletPreview
                      ? "grid grid-cols-1 md:grid-cols-12 gap-7 items-center"
                      : "grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-16 items-center"
                }
              >
                {/* Content Column */}
                <div
                  className={
                    isMobilePreview
                      ? "space-y-4"
                      : isTabletPreview
                        ? `md:col-span-6 space-y-4 ${imageFirstOnDesktop ? "md:order-2" : "md:order-1"}`
                        : `lg:col-span-6 space-y-5 sm:space-y-6 ${imageFirstOnDesktop ? "lg:order-2" : "lg:order-1"}`
                  }
                >
                  {card.category.trim() && (
                    <span
                      style={{
                        backgroundColor: hexToRgba(card.accent_color || "#4058F5", 0.12),
                        color: card.accent_color || "#4058F5",
                      }}
                      className="inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em]"
                    >
                      {card.category}
                    </span>
                  )}

                  <h2
                    className={
                      isMobilePreview
                        ? "font-sans text-2xl font-bold leading-[1.12] tracking-tight"
                        : isTabletPreview
                          ? "font-sans text-3xl font-bold leading-[1.1] tracking-tight"
                          : "font-sans text-2xl sm:text-4xl lg:text-[2.65rem] xl:text-[3.1rem] font-bold leading-[1.08] tracking-tight"
                    }
                  >
                    {renderHighlightedHeading(
                      card.heading,
                      card.highlighted_heading,
                      card.accent_color || "#4058F5",
                    )}
                  </h2>

                  {card.description.trim() && (
                    <p
                      className={
                        isMobilePreview
                          ? "text-sm leading-relaxed opacity-85"
                          : "text-sm sm:text-base lg:text-lg leading-relaxed opacity-85 max-w-xl"
                      }
                    >
                      {card.description}
                    </p>
                  )}

                  {(card.achievement.trim() || card.achievement_description.trim()) && (
                    <div className="inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl bg-white/75 border border-black/[0.06] px-4 py-2.5 shadow-2xs">
                      {card.achievement.trim() && (
                        <span
                          className="text-lg sm:text-xl font-extrabold tabular-nums"
                          style={{ color: card.accent_color || "#4058F5" }}
                        >
                          {card.achievement}
                        </span>
                      )}
                      {card.achievement_description.trim() && (
                        <span className="text-xs sm:text-sm font-medium opacity-80">
                          {card.achievement_description}
                        </span>
                      )}
                    </div>
                  )}

                  {card.integration_logos.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {card.integration_logos.map((logo, lIdx) => (
                        <div
                          key={`${logo.logo_url}-${lIdx}`}
                          className="h-9 rounded-xl bg-white/85 border border-black/[0.06] px-3 flex items-center gap-2 shadow-2xs"
                        >
                          <img
                            src={logo.logo_url}
                            alt={logo.name || "Integration"}
                            loading="lazy"
                            decoding="async"
                            className="h-5 w-auto max-w-[80px] object-contain"
                          />
                          {logo.name && (
                            <span className="text-xs font-medium opacity-80">{logo.name}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {(card.primary_button_text.trim() || card.secondary_button_text.trim()) && (
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      {card.primary_button_text.trim() && (
                        <a
                          href={card.primary_button_url || "#contact"}
                          style={{
                            backgroundColor: card.accent_color || "#4058F5",
                            color: primaryText,
                          }}
                          className="group inline-flex items-center gap-2 rounded-full px-5 sm:px-6 py-3 text-sm font-semibold shadow-sm hover:-translate-y-0.5 hover:brightness-105 transition-all"
                        >
                          {card.primary_button_text}
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </a>
                      )}
                      {card.secondary_button_text.trim() && (
                        <a
                          href={card.secondary_button_url || "#work"}
                          style={{ color: card.text_color || "#071B36" }}
                          className="inline-flex items-center gap-2 rounded-full bg-white/85 border border-black/10 px-5 sm:px-6 py-3 text-sm font-semibold hover:bg-white hover:-translate-y-0.5 transition-all"
                        >
                          {card.secondary_button_text}
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Visual / 3D Illustration Column */}
                <div
                  className={
                    isMobilePreview
                      ? ""
                      : isTabletPreview
                        ? `md:col-span-6 ${imageFirstOnDesktop ? "md:order-1" : "md:order-2"}`
                        : `lg:col-span-6 ${imageFirstOnDesktop ? "lg:order-1" : "lg:order-2"}`
                  }
                >
                  {card.image_url.trim() ? (
                    <div className="rounded-2xl sm:rounded-3xl overflow-hidden bg-white/75 border border-black/[0.06] shadow-[0_24px_55px_-15px_rgba(7,27,54,0.2)]">
                      <img
                        src={card.image_url}
                        alt={card.heading || card.category || "Feature illustration"}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-auto max-h-[440px] object-cover block"
                      />
                    </div>
                  ) : (
                    <CardVisualFallback card={card} />
                  )}
                </div>
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
}

export function StackingFeatureSections({
  initialSections,
}: {
  initialSections?: StackingFeatureSection[];
}) {
  const fetchPublished = useServerFn(getPublishedStackingSections);
  const { data: sections } = useQuery({
    queryKey: ["homepage-stacking-sections"],
    queryFn: () => fetchPublished(),
    initialData: initialSections ?? DEFAULT_STACKING_SECTIONS,
    staleTime: 15_000,
  });

  const list = sections ?? initialSections ?? DEFAULT_STACKING_SECTIONS;
  if (list.filter((s) => s.is_visible).length === 0) return null;

  return (
    <section
      id="stacking-features"
      aria-label="Featured capabilities"
      className="relative bg-white py-10 sm:py-16 lg:py-24 overflow-x-clip"
    >
      <StackingFeatureCardsView sections={list} stickyTopBase={92} />
    </section>
  );
}
