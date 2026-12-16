import { useCallback, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowLeft, Crown, Gift, PartyPopper, Star, Trophy, Zap } from "lucide-react";

const CONFETTI_COLORS = [
  "#f97316",
  "#ec4899",
  "#8b5cf6",
  "#1565d8",
  "#10b981",
  "#f59e0b",
  "#06b6d4",
];

type FloatingPiece = {
  id: number;
  left: string;
  top: string;
  size: number;
  color: string;
  shape: "rect" | "circle" | "diamond";
  rotate: number;
  duration: number;
  delay: number;
};

const FLOATING_CONFETTI: FloatingPiece[] = [
  {
    id: 1,
    left: "6%",
    top: "14%",
    size: 10,
    color: "#f97316",
    shape: "rect",
    rotate: 24,
    duration: 4.2,
    delay: 0,
  },
  {
    id: 2,
    left: "14%",
    top: "74%",
    size: 8,
    color: "#ec4899",
    shape: "circle",
    rotate: 0,
    duration: 5.1,
    delay: 0.4,
  },
  {
    id: 3,
    left: "22%",
    top: "24%",
    size: 9,
    color: "#1565d8",
    shape: "diamond",
    rotate: 45,
    duration: 4.6,
    delay: 0.2,
  },
  {
    id: 4,
    left: "86%",
    top: "18%",
    size: 11,
    color: "#8b5cf6",
    shape: "rect",
    rotate: -32,
    duration: 4.8,
    delay: 0.1,
  },
  {
    id: 5,
    left: "92%",
    top: "68%",
    size: 9,
    color: "#10b981",
    shape: "circle",
    rotate: 0,
    duration: 4.4,
    delay: 0.5,
  },
  {
    id: 6,
    left: "78%",
    top: "82%",
    size: 10,
    color: "#f59e0b",
    shape: "diamond",
    rotate: 45,
    duration: 5.3,
    delay: 0.3,
  },
  {
    id: 7,
    left: "48%",
    top: "10%",
    size: 8,
    color: "#06b6d4",
    shape: "rect",
    rotate: 15,
    duration: 4.9,
    delay: 0.6,
  },
  {
    id: 8,
    left: "64%",
    top: "14%",
    size: 7,
    color: "#ec4899",
    shape: "circle",
    rotate: 0,
    duration: 4.1,
    delay: 0.25,
  },
  {
    id: 9,
    left: "32%",
    top: "86%",
    size: 9,
    color: "#1565d8",
    shape: "rect",
    rotate: -18,
    duration: 5.0,
    delay: 0.45,
  },
  {
    id: 10,
    left: "90%",
    top: "40%",
    size: 8,
    color: "#f97316",
    shape: "diamond",
    rotate: 45,
    duration: 4.7,
    delay: 0.15,
  },
];

const UPCOMING_HIGHLIGHTS = [
  {
    icon: Trophy,
    title: "Bigger Milestone Rewards",
    desc: "Tiered cash & bonus perks unlocking on every referral milestone.",
    tone: "bg-amber-50 text-amber-600 border-amber-200/80",
  },
  {
    icon: Crown,
    title: "VIP Partner Tiers",
    desc: "Unlock priority rewards & exclusive partner privileges as you grow.",
    tone: "bg-violet-50 text-violet-600 border-violet-200/80",
  },
  {
    icon: Zap,
    title: "Surprise Bonus Drops",
    desc: "Seasonal gift cards, vouchers, and instant reward celebrations.",
    tone: "bg-pink-50 text-pink-600 border-pink-200/80",
  },
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
  isCircle: boolean;
}

export function RewardsComingSoon({
  variant = "page",
  onRequestAccess,
  accessRequested = false,
  isRequestingAccess = false,
}: {
  variant?: "portal" | "page";
  onRequestAccess?: () => void;
  accessRequested?: boolean;
  isRequestingAccess?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  const spawnBurst = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(rect.width, 320);
    canvas.height = Math.max(rect.height, 320);

    const originX = canvas.width * 0.5;
    const originY = canvas.height * 0.34;
    const next: Particle[] = [];

    for (let i = 0; i < 68; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 6.5;
      next.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 11,
        alpha: 1,
        isCircle: i % 4 === 0,
      });
    }

    particlesRef.current = [...particlesRef.current, ...next];

    if (rafRef.current !== null) return;

    const tick = () => {
      const c = canvasRef.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) {
        rafRef.current = null;
        return;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      const alive: Particle[] = [];

      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.vx *= 0.99;
        p.rotation += p.vr;
        p.alpha -= 0.011;

        if (p.alpha > 0.02 && p.y < c.height + 30) {
          alive.push(p);
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          if (p.isCircle) {
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }
      }

      particlesRef.current = alive;
      if (alive.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      spawnBurst();
    }, 220);

    return () => {
      window.clearTimeout(timer);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [spawnBurst]);

  return (
    <div className={variant === "page" ? "py-10 sm:py-16 px-4 sm:px-6" : ""}>
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className={`relative mx-auto overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#FFF7ED] via-white to-[#EEF4FF] shadow-sm ${
          variant === "page" ? "max-w-4xl" : "w-full"
        }`}
      >
        {/* Confetti Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#f97316] via-[#ec4899] via-[#8b5cf6] to-[#1565d8]" />

        {/* Soft Confetti Glow Orbs */}
        <div className="pointer-events-none absolute -top-20 -left-20 h-60 w-60 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-pink-300/20 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-blue-300/15 blur-3xl" />

        {/* Floating Confetti Pieces */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {FLOATING_CONFETTI.map((piece) => (
            <motion.span
              key={piece.id}
              animate={{
                y: [0, -14, 4, 0],
                rotate: [piece.rotate, piece.rotate + 28, piece.rotate - 16, piece.rotate],
                opacity: [0.65, 1, 0.7, 0.65],
              }}
              transition={{
                duration: piece.duration,
                repeat: Infinity,
                ease: "easeInOut",
                delay: piece.delay,
              }}
              style={{
                left: piece.left,
                top: piece.top,
                width: piece.size,
                height: piece.shape === "rect" ? piece.size * 0.55 : piece.size,
                backgroundColor: piece.color,
              }}
              className={`absolute block shadow-2xs ${
                piece.shape === "circle"
                  ? "rounded-full"
                  : piece.shape === "diamond"
                    ? "rounded-[2px]"
                    : "rounded-[3px]"
              }`}
            />
          ))}
        </div>

        {/* Interactive Confetti Canvas */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full z-10"
          aria-hidden="true"
        />

        {/* Foreground Content */}
        <div className="relative z-20 px-5 py-10 sm:px-10 sm:py-14 text-center">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.08 }}
            className="mx-auto inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/90 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-orange-600 shadow-2xs backdrop-blur"
          >
            <PartyPopper className="h-3.5 w-3.5 text-pink-500" />
            Referral Portal · Rewards Upgrade
          </motion.div>

          <motion.div
            whileHover={{ scale: 1.06, rotate: [-2, 4, -2, 0] }}
            className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f97316] via-[#ec4899] to-[#8b5cf6] text-white shadow-md ring-4 ring-white/90"
          >
            <Gift className="h-9 w-9" />
          </motion.div>

          <h1 className="mt-6 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900">
            More Rewards{" "}
            <span className="bg-gradient-to-r from-[#f97316] via-[#ec4899] to-[#1565d8] bg-clip-text text-transparent">
              Coming Soon
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-slate-600 leading-relaxed">
            We are upgrading our Referral Rewards Portal with bigger milestones, surprise gift
            drops, and exciting new celebration perks. Stay tuned!
          </p>

          {variant === "portal" && onRequestAccess && (
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {accessRequested ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-emerald-700 shadow-2xs">
                  Access Requested — Our team will unlock your Referral Portal soon.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onRequestAccess}
                  disabled={isRequestingAccess}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isRequestingAccess ? "Requesting Access..." : "Request Access"}
                </button>
              )}
            </div>
          )}

          {variant === "page" && (
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-blue-200 bg-white/95 px-5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:text-[#1565d8]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Link>
            </div>
          )}

          {/* Upcoming Perks Grid */}
          <div className="mt-10 grid gap-3 sm:grid-cols-3 text-left">
            {UPCOMING_HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14 + idx * 0.06 }}
                  className="rounded-2xl border border-white bg-white/90 p-4 shadow-2xs backdrop-blur"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${item.tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="text-sm font-bold text-slate-900">{item.title}</div>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-7 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-slate-600">
            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
            Launching shortly across all Dev Creative Works client portals
          </div>
        </div>
      </motion.section>
    </div>
  );
}
