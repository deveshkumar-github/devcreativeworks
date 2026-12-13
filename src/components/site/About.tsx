import { useEffect, useRef } from "react";
import { Eye, Heart, MousePointer2, Sparkles, Target } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

function AnimatedCursor({
  reduceMotion,
  x,
  y,
  scale = [1, 1, 0.82, 1, 1, 0.82, 1, 1],
  times = [0, 0.22, 0.27, 0.33, 0.65, 0.7, 0.76, 1],
  duration = 5.5,
}: {
  reduceMotion: boolean;
  x: number[];
  y: number[];
  scale?: number[];
  times?: number[];
  duration?: number;
}) {
  if (reduceMotion) return null;
  return (
    <motion.div
      animate={{ x, y, scale }}
      transition={{ duration, times, repeat: Infinity, ease: "easeInOut" }}
      className="pointer-events-none absolute left-0 top-0 z-30 drop-shadow-[0_4px_10px_rgba(7,27,54,0.35)]"
    >
      <MousePointer2 className="h-4.5 w-4.5 fill-[#071B36] text-white stroke-[1.75]" />
    </motion.div>
  );
}

type CoverVariant = "story" | "vision" | "mission";

function AnimatedCoverCanvas({
  variant,
  reduceMotion,
}: {
  variant: CoverVariant;
  reduceMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let isVisible = true;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = !!entry?.isIntersecting;
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    // Pre-seeded deterministic nodes for network / particle motion
    const nodes = Array.from({ length: 18 }, (_, i) => ({
      bx: ((i * 73 + 19) % 100) / 100,
      by: ((i * 47 + 31) % 100) / 100,
      phase: i * 0.7,
      speed: 0.5 + (i % 5) * 0.18,
      r: 2 + (i % 3) * 1.2,
    }));

    const drawFrame = (now: number) => {
      const t = reduceMotion ? 0 : (now - start) / 1000;
      const w = canvas.clientWidth || 360;
      const h = canvas.clientHeight || 192;

      ctx.clearRect(0, 0, w, h);

      if (variant === "story") {
        // Soft luminous blue-to-lavender mesh + fluid ribbons
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, "#EEF8FF");
        bg.addColorStop(0.55, "#dbeafe");
        bg.addColorStop(1, "#ede9fe");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Animated gradient orbs
        const orbs = [
          {
            x: 0.25 + Math.sin(t * 0.7) * 0.1,
            y: 0.35 + Math.cos(t * 0.6) * 0.12,
            r: 90,
            c: "rgba(64,88,245,0.22)",
          },
          {
            x: 0.75 + Math.cos(t * 0.55) * 0.1,
            y: 0.65 + Math.sin(t * 0.8) * 0.1,
            r: 100,
            c: "rgba(56,189,248,0.25)",
          },
        ];
        for (const o of orbs) {
          const rg = ctx.createRadialGradient(o.x * w, o.y * h, 0, o.x * w, o.y * h, o.r);
          rg.addColorStop(0, o.c);
          rg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(o.x * w, o.y * h, o.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Flowing Bezier ribbons
        for (let wave = 0; wave < 3; wave++) {
          ctx.beginPath();
          const baseY = h * (0.34 + wave * 0.18);
          for (let x = 0; x <= w; x += 10) {
            const y =
              baseY +
              Math.sin(x * 0.018 + t * (1.2 + wave * 0.3) + wave) * 14 +
              Math.cos(x * 0.01 - t * 0.8) * 6;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle =
            wave === 0
              ? "rgba(64,88,245,0.38)"
              : wave === 1
                ? "rgba(14,165,233,0.34)"
                : "rgba(255,255,255,0.75)";
          ctx.lineWidth = wave === 2 ? 2.5 : 2;
          ctx.stroke();
        }
      } else if (variant === "vision") {
        // Deep emerald gradient + animated digital network across Bharat
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, "#004735");
        bg.addColorStop(0.55, "#005E46");
        bg.addColorStop(1, "#1e663b");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Subtle sweeping radar glow
        const cx = w * 0.5;
        const cy = h * 0.52;
        const pulse = (t * 0.45) % 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 30 + pulse * Math.max(w, h) * 0.48, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(138, 223, 240, ${(1 - pulse) * 0.35})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Moving nodes & connecting lines
        const pts = nodes.map((n) => ({
          x: n.bx * w + Math.sin(t * n.speed + n.phase) * 14,
          y: n.by * h + Math.cos(t * n.speed * 0.8 + n.phase) * 10,
          r: n.r,
          i: n.phase,
        }));

        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const dx = pts[i].x - pts[j].x;
            const dy = pts[i].y - pts[j].y;
            const dist = Math.hypot(dx, dy);
            if (dist < 105) {
              ctx.beginPath();
              ctx.moveTo(pts[i].x, pts[i].y);
              ctx.lineTo(pts[j].x, pts[j].y);
              ctx.strokeStyle = `rgba(138, 223, 240, ${(1 - dist / 105) * 0.35})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }

        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = i % 3 === 0 ? "#CBD810" : "#8ADFF0";
          ctx.fill();
        }
      } else {
        // Mission: Warm peach & lavender kinetic arcs + rising glowing particles
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, "#FFF0EB");
        bg.addColorStop(0.55, "#F3F0FF");
        bg.addColorStop(1, "#F5F0E5");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Warm moving light blobs
        const b1x = w * (0.3 + Math.sin(t * 0.6) * 0.14);
        const b1y = h * (0.45 + Math.cos(t * 0.7) * 0.12);
        const rg1 = ctx.createRadialGradient(b1x, b1y, 0, b1x, b1y, 95);
        rg1.addColorStop(0, "rgba(184,75,25,0.18)");
        rg1.addColorStop(1, "rgba(255,240,235,0)");
        ctx.fillStyle = rg1;
        ctx.beginPath();
        ctx.arc(b1x, b1y, 95, 0, Math.PI * 2);
        ctx.fill();

        const b2x = w * (0.72 + Math.cos(t * 0.5) * 0.12);
        const b2y = h * (0.55 + Math.sin(t * 0.65) * 0.12);
        const rg2 = ctx.createRadialGradient(b2x, b2y, 0, b2x, b2y, 95);
        rg2.addColorStop(0, "rgba(64,88,245,0.16)");
        rg2.addColorStop(1, "rgba(243,240,255,0)");
        ctx.fillStyle = rg2;
        ctx.beginPath();
        ctx.arc(b2x, b2y, 95, 0, Math.PI * 2);
        ctx.fill();

        // Rising gentle particles
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const py = (((n.by * h - t * 24 * n.speed) % h) + h) % h;
          const px = n.bx * w + Math.sin(t * 1.1 + n.phase) * 10;
          ctx.beginPath();
          ctx.arc(px, py, n.r * 1.1, 0, Math.PI * 2);
          ctx.fillStyle =
            i % 3 === 0
              ? "rgba(184,75,25,0.38)"
              : i % 3 === 1
                ? "rgba(64,88,245,0.32)"
                : "rgba(0,94,70,0.32)";
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      if (isVisible) {
        drawFrame(now);
      }
      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    drawFrame(start);
    if (!reduceMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [variant, reduceMotion]);

  return (
    <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full block" />
  );
}

function StoryCover({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[linear-gradient(135deg,#EEF8FF_0%,#dbeafe_55%,#f3f0ff_100%)] p-4 flex items-center justify-center">
      <div
        className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#4058F5]/15 blur-2xl"
        aria-hidden="true"
      />

      {/* Mini Interactive Brand & Web Builder Video Reel */}
      <div className="relative w-full max-w-[250px] rounded-2xl border border-white/90 bg-white/95 p-3.5 shadow-[0_20px_45px_-14px_rgba(7,27,54,0.22)]">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#4058F5]" />
            <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
            <span className="h-2 w-2 rounded-full bg-slate-200" />
          </div>
          <motion.span
            animate={
              reduceMotion
                ? undefined
                : {
                  backgroundColor: ["#EEF8FF", "#EEF8FF", "#DCFCE7", "#DCFCE7", "#EEF8FF"],
                  color: ["#4058F5", "#4058F5", "#15803D", "#15803D", "#4058F5"],
                }
            }
            transition={{ duration: 5.5, times: [0, 0.65, 0.72, 0.92, 1], repeat: Infinity }}
            className="inline-flex items-center gap-1 rounded-full bg-[#EEF8FF] px-2 py-0.5 text-[10px] font-bold text-[#4058F5]"
          >
            <Sparkles className="h-2.5 w-2.5" /> Brand Studio
          </motion.span>
        </div>

        {/* Simulated Content Blocks */}
        <div className="space-y-1.5">
          <motion.div
            animate={reduceMotion ? undefined : { width: ["65%", "65%", "88%", "88%", "65%"] }}
            transition={{ duration: 5.5, times: [0, 0.24, 0.36, 0.9, 1], repeat: Infinity }}
            className="h-2.5 rounded-full bg-[#071B36]/85"
          />
          <div className="h-2 w-1/2 rounded-full bg-slate-200" />
        </div>

        {/* Clickable Theme Bar + Launch Button */}
        <div className="mt-3 flex items-center gap-2">
          <div className="relative flex-1 h-8 rounded-xl overflow-hidden bg-slate-100 p-1 flex items-center gap-1.5">
            <motion.div
              animate={
                reduceMotion
                  ? undefined
                  : {
                    backgroundColor: ["#4058F5", "#4058F5", "#005E46", "#005E46", "#4058F5"],
                    scale: [1, 1, 0.94, 1, 1],
                  }
              }
              transition={{
                duration: 5.5,
                times: [0, 0.24, 0.29, 0.38, 1],
                repeat: Infinity,
              }}
              className="h-full flex-1 rounded-lg bg-[#4058F5]"
            />
            <div className="h-full w-6 rounded-lg bg-[#CBD810]" />
          </div>

          <motion.div
            animate={
              reduceMotion
                ? undefined
                : {
                  scale: [1, 1, 0.9, 1.05, 1],
                  backgroundColor: ["#FFF0EB", "#FFF0EB", "#4058F5", "#4058F5", "#FFF0EB"],
                  color: ["#B84B19", "#B84B19", "#FFFFFF", "#FFFFFF", "#B84B19"],
                }
            }
            transition={{ duration: 5.5, times: [0, 0.68, 0.73, 0.92, 1], repeat: Infinity }}
            className="h-8 px-2.5 rounded-xl border border-black/[0.06] flex items-center justify-center text-[10px] font-bold"
          >
            Launch
          </motion.div>
        </div>

        {/* Click Ripple Effect */}
        {!reduceMotion && (
          <>
            <motion.span
              animate={{ scale: [0.3, 1.8], opacity: [0, 0.7, 0] }}
              transition={{
                duration: 0.55,
                repeat: Infinity,
                repeatDelay: 4.95,
                delay: 1.45,
              }}
              className="pointer-events-none absolute left-[64px] top-[96px] h-5 w-5 rounded-full border-2 border-[#4058F5]"
            />
            <motion.span
              animate={{ scale: [0.3, 1.8], opacity: [0, 0.7, 0] }}
              transition={{
                duration: 0.55,
                repeat: Infinity,
                repeatDelay: 4.95,
                delay: 3.85,
              }}
              className="pointer-events-none absolute left-[198px] top-[96px] h-5 w-5 rounded-full border-2 border-[#4058F5]"
            />
          </>
        )}

        {/* Animated Mouse Cursor */}
        <AnimatedCursor
          reduceMotion={reduceMotion}
          x={[22, 66, 66, 66, 198, 198, 198, 22]}
          y={[26, 98, 98, 98, 98, 98, 98, 26]}
        />
      </div>
    </div>
  );
}

function VisionCover({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[linear-gradient(145deg,#005E46_0%,#03563E_52%,#267242_100%)] p-4 flex items-center justify-center text-white">
      {/* Live Analytics & Growing Graph Video Reel */}
      <div className="relative w-full max-w-[250px] rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md p-3.5 shadow-[0_20px_45px_-14px_rgba(0,30,20,0.55)]">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#8ADFF0]">
              Growth Index
            </div>
            <div className="text-xl font-extrabold tracking-tight text-white tabular-nums leading-tight">
              100,000+
            </div>
          </div>
          <motion.span
            animate={reduceMotion ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="rounded-full bg-[#CBD810] px-2 py-0.5 text-[10px] font-extrabold text-black tabular-nums"
          >
            +240% ↑
          </motion.span>
        </div>

        {/* Continuous Growing Line + Bars Graph */}
        <div className="relative mt-2.5 h-20 w-full rounded-xl bg-black/20 border border-white/10 px-2.5 pt-3 pb-1.5 overflow-hidden">
          {/* Growing Bars */}
          <div className="absolute inset-x-2.5 bottom-1.5 flex items-end gap-1.5 h-12">
            {[28, 44, 58, 72, 92].map((h, idx) => (
              <motion.div
                key={h}
                animate={
                  reduceMotion
                    ? undefined
                    : {
                      height: [`${Math.round(h * 0.35)}%`, `${h}%`, `${h}%`, `${Math.round(h * 0.35)}%`],
                    }
                }
                transition={{
                  duration: 5.5,
                  times: [0, 0.45, 0.88, 1],
                  delay: idx * 0.08,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{ height: `${h}%` }}
                className={`flex-1 rounded-t ${idx === 4 ? "bg-[#CBD810]/85" : idx >= 2 ? "bg-[#8ADFF0]/70" : "bg-white/25"
                  }`}
              />
            ))}
          </div>

          {/* Growing Trajectory Curve SVG */}
          <svg
            viewBox="0 0 210 64"
            className="relative z-10 w-full h-full overflow-visible"
            fill="none"
          >
            <motion.path
              d="M 6 54 C 46 48, 80 34, 118 28 C 148 23, 174 14, 202 6"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={reduceMotion ? undefined : { pathLength: 0 }}
              animate={
                reduceMotion ? undefined : { pathLength: [0, 1, 1, 0] }
              }
              transition={{
                duration: 5.5,
                times: [0, 0.5, 0.88, 1],
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
            <motion.circle
              cx="202"
              cy="6"
              r="4"
              fill="#CBD810"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              animate={reduceMotion ? undefined : { scale: [0.6, 1.25, 0.9, 0.6] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            />
          </svg>
        </div>

        {/* Animated Cursor Inspecting Peak Node */}
        <AnimatedCursor
          reduceMotion={reduceMotion}
          x={[34, 198, 198, 198, 120, 120, 34]}
          y={[98, 56, 56, 56, 78, 78, 98]}
          scale={[1, 1, 0.82, 1, 1, 0.82, 1]}
          times={[0, 0.42, 0.48, 0.56, 0.78, 0.84, 1]}
        />
      </div>
    </div>
  );
}

function MissionCover({ reduceMotion }: { reduceMotion: boolean }) {
  const rows = [
    {
      reverse: false,
      duration: "22s",
      tags: [
        { label: "Clothing & Boutiques", tone: "bg-white text-[#071B36]" },
        { label: "Food & Bakeries", tone: "bg-[#FFF0EB] text-[#B84B19]" },
        { label: "Cafes & Kitchens", tone: "bg-[#EEF8FF] text-[#071B36]" },
        { label: "Jewellery", tone: "bg-[#F3F0FF] text-[#4058F5]" },
        { label: "Salons & Spas", tone: "bg-white text-[#071B36]" },
      ],
    },
    {
      reverse: true,
      duration: "25s",
      tags: [
        { label: "Kirana & Groceries", tone: "bg-[#F5F0E5] text-[#071B36]" },
        { label: "Schools & Coaching", tone: "bg-white text-[#4058F5]" },
        { label: "Temples & Trusts", tone: "bg-[#FFF0EB] text-[#B84B19]" },
        { label: "Clinics & Pharmacies", tone: "bg-[#EEF8FF] text-[#005E46]" },
        { label: "Handicrafts", tone: "bg-white text-[#071B36]" },
      ],
    },
    {
      reverse: false,
      duration: "20s",
      tags: [
        { label: "Local Startups", tone: "bg-[#071B36] text-white" },
        { label: "Fitness & Yoga", tone: "bg-white text-[#005E46]" },
        { label: "Real Estate", tone: "bg-[#F3F0FF] text-[#4058F5]" },
        { label: "Photography", tone: "bg-[#FFF0EB] text-[#B84B19]" },
        { label: "Electronics", tone: "bg-white text-[#071B36]" },
      ],
    },
  ];

  return (
    <div
      className="relative h-48 sm:h-52 w-full overflow-hidden bg-[linear-gradient(135deg,#FFF0EB_0%,#F3F0FF_58%,#F5F0E5_100%)] py-4 flex flex-col justify-center gap-2.5"
      style={{
        maskImage: "linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)",
      }}
    >
      {rows.map((row, rIdx) => (
        <div key={rIdx} className="group/row overflow-hidden">
          <div
            className={`flex w-max gap-2.5 ${reduceMotion ? "" : "group-hover/row:[animation-play-state:paused]"
              }`}
            style={
              reduceMotion
                ? undefined
                : {
                  animation: `marquee-x ${row.duration} linear infinite ${row.reverse ? "reverse" : "normal"
                    }`,
                  willChange: "transform",
                }
            }
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-2.5">
                {row.tags.map((t, tIdx) => (
                  <span
                    key={`${dup}-${tIdx}-${t.label}`}
                    className={`inline-flex items-center rounded-full border border-black/[0.07] px-3.5 py-1.5 text-[11px] font-semibold whitespace-nowrap shadow-[0_6px_18px_-8px_rgba(7,27,54,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#071B36] hover:text-white cursor-default ${t.tone}`}
                  >
                    {t.label}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function About() {
  const reduceMotion = !!useReducedMotion();

  const cards = [
    {
      num: "01",
      icon: Heart,
      iconBg: "bg-[#4058F5] text-white",
      borderGradient:
        "bg-gradient-to-br from-[#4058F5]/55 via-[#8ADFF0]/75 to-[#4058F5]/25 hover:from-[#4058F5] hover:via-[#38bdf8] hover:to-[#4058F5]/70",
      hoverGlow: "hover:shadow-[0_24px_60px_-16px_rgba(64,88,245,0.28)]",
      title: "Our Story",
      body: "Every growing business deserves a digital identity. We're building more than websites — we're building brands that inspire trust, attract customers, and create opportunities.",
      cover: <StoryCover reduceMotion={reduceMotion} />,
    },
    {
      num: "02",
      icon: Eye,
      iconBg: "bg-[#005E46] text-white",
      borderGradient:
        "bg-gradient-to-br from-[#005E46]/70 via-[#CBD810]/85 to-[#8ADFF0]/60 hover:from-[#005E46] hover:via-[#CBD810] hover:to-[#267242]",
      hoverGlow: "hover:shadow-[0_24px_60px_-16px_rgba(0,94,70,0.3)]",
      title: "Vision",
      body: "To empower 100,000+ businesses with digital transformation — across cities, towns and villages of India.",
      cover: <VisionCover reduceMotion={reduceMotion} />,
    },
    {
      num: "03",
      icon: Target,
      iconBg: "bg-[#B84B19] text-white",
      borderGradient:
        "bg-gradient-to-br from-[#B84B19]/60 via-[#f59e0b]/40 to-[#4058F5]/45 hover:from-[#B84B19] hover:via-[#fb923c] hover:to-[#4058F5]",
      hoverGlow: "hover:shadow-[0_24px_60px_-16px_rgba(184,75,25,0.28)]",
      title: "Mission",
      body: "Making professional digital solutions accessible to every entrepreneur, school, temple and organization.",
      cover: <MissionCover reduceMotion={reduceMotion} />,
    },
  ];

  return (
    <section id="about" className="relative py-20 sm:py-28 bg-[#F8FAFC] overflow-hidden scroll-mt-24">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={reduceMotion ? undefined : { opacity: 0, y: 20 }}
          whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55 }}
          className="max-w-3xl mb-12 sm:mb-16"
        >
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#005E46] shadow-2xs mb-4">
            About us
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold text-[#071B36] leading-[1.08] tracking-tight">
            Crafted for businesses that want to be{" "}
            <span className="font-serif italic font-normal text-[#005E46]">taken seriously.</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <motion.article
                key={c.title}
                initial={reduceMotion ? undefined : { opacity: 0, y: 32 }}
                whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: i * 0.1 }}
                whileHover={reduceMotion ? undefined : { y: -8 }}
                className={`group rounded-[30px] p-[2px] shadow-[0_14px_38px_-16px_rgba(7,27,54,0.14)] transition-all duration-300 ${c.borderGradient} ${c.hoverGlow}`}
              >
                <div className="flex h-full flex-col overflow-hidden rounded-[28px] bg-white ring-1 ring-inset ring-white/80">
                  {/* Looping Animated Cover Reel */}
                  <div className="relative border-b border-slate-100">
                    {c.cover}
                    <span className="absolute top-3 left-3.5 rounded-full bg-white/90 backdrop-blur-xs border border-black/[0.06] px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-slate-700 tabular-nums">
                      {c.num}
                    </span>
                  </div>

                  {/* Card Copy */}
                  <div className="flex-1 p-6 sm:p-8 flex flex-col">
                    <div className="flex items-center gap-3 mb-4">
                      <motion.div
                        whileHover={reduceMotion ? undefined : { rotate: 10, scale: 1.08 }}
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${c.iconBg}`}
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </motion.div>
                      <h3 className="text-xl font-bold text-[#071B36] tracking-tight">{c.title}</h3>
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{c.body}</p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
