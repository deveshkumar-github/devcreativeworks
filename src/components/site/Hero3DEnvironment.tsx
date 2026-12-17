import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

/**
 * Custom 3D floating environment for the homepage hero harmonized with the
 * #8ADFF0 sky, #267242 / #03563E / #005E46 landscape & emerald palette,
 * #CBD810 highlights, and crisp #FFFFFF geometry.
 */
export function Hero3DEnvironment() {
  const stageRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 75, damping: 22, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 75, damping: 22, mass: 0.6 });

  const bgShiftX = useTransform(smoothX, [-1, 1], [-14, 14]);
  const bgShiftY = useTransform(smoothY, [-1, 1], [-10, 10]);

  const midX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const midY = useTransform(smoothY, [-1, 1], [-14, 14]);

  const fgX = useTransform(smoothX, [-1, 1], [-30, 30]);
  const fgY = useTransform(smoothY, [-1, 1], [-22, 22]);

  useEffect(() => {
    if (reduceMotion) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      rawX.set(Math.max(-1, Math.min(1, nx)));
      rawY.set(Math.max(-1, Math.min(1, ny)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [rawX, rawY, reduceMotion]);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="relative mx-auto w-full max-w-6xl h-[220px] sm:h-[270px] lg:h-[310px] select-none pointer-events-none"
      style={{ perspective: "1400px" }}
    >
      {/* Sculpted Atmospheric Sky-to-Landscape Glow */}
      <motion.div
        style={reduceMotion ? undefined : { x: bgShiftX, y: bgShiftY }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <div className="h-[260px] w-[420px] sm:h-[340px] sm:w-[680px] rounded-full bg-gradient-to-tr from-[#267242]/55 via-[#8ADFF0]/45 to-[#CBD810]/20 blur-[80px]" />
      </motion.div>

      {/* Depth-of-field Background Spheres & Torus (Branding Geometry) */}
      <motion.div
        style={reduceMotion ? undefined : { x: bgShiftX, y: bgShiftY }}
        className="absolute inset-0"
      >
        {/* Distant soft-focus sky-cyan sphere */}
        <motion.div
          animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute left-[10%] top-[12%] h-10 w-10 sm:h-14 sm:w-14 rounded-full blur-[1px] opacity-85"
          style={{
            background:
              "radial-gradient(circle at 30% 28%, #ffffff 0%, #8ADFF0 42%, #267242 84%, #005E46 100%)",
            boxShadow: "0 20px 45px rgba(0,94,70,0.35)",
          }}
        />

        {/* Sculptural White 3D Torus Ring */}
        <motion.div
          animate={reduceMotion ? undefined : { y: [0, 12, 0], rotate: [12, 20, 12] }}
          transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute right-[13%] top-[8%] h-16 w-16 sm:h-24 sm:w-24 rounded-full border-[8px] sm:border-[12px] border-white/85 opacity-95"
          style={{
            background: "transparent",
            boxShadow:
              "inset 0 4px 10px rgba(255,255,255,0.95), inset 0 -6px 14px rgba(0,94,70,0.45), 0 22px 45px rgba(0,50,36,0.45)",
          }}
        />

        {/* Small lime-accent sphere far right */}
        <motion.div
          animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
          className="hidden sm:block absolute right-[4%] bottom-[22%] h-9 w-9 rounded-full blur-[0.5px] opacity-85"
          style={{
            background: "radial-gradient(circle at 28% 28%, #ffffff 0%, #CBD810 48%, #267242 92%)",
            boxShadow: "0 16px 32px rgba(0,50,36,0.45)",
          }}
        />
      </motion.div>

      {/* Midground Main 3D Composition */}
      <motion.div
        style={reduceMotion ? undefined : { x: midX, y: midY }}
        className="absolute inset-0 flex items-center justify-center"
      >
        {/* 1. WEBSITE DEVELOPMENT — Tilted 3D Floating Browser Window */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, ease: "easeOut" }}
          className="relative z-20"
        >
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
            transition={{ duration: 6.4, repeat: Infinity, ease: "easeInOut" }}
            className="w-[245px] sm:w-[340px] lg:w-[400px] rounded-2xl sm:rounded-3xl p-[1.5px]"
            style={{
              transform: "rotateX(10deg) rotateY(-10deg) rotateZ(-2deg)",
              background:
                "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(138,223,240,0.55) 50%, rgba(203,216,16,0.65) 100%)",
              boxShadow:
                "0 36px 80px -18px rgba(0,40,28,0.68), 0 0 50px -12px rgba(138,223,240,0.35)",
            }}
          >
            <div className="rounded-[15px] sm:rounded-[23px] bg-gradient-to-br from-[#03563E]/96 via-[#005E46]/96 to-[#023f2e]/98 overflow-hidden backdrop-blur-xl">
              {/* Browser Chrome */}
              <div className="flex items-center justify-between px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-white/15 bg-white/[0.06]">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-white/90 shadow-xs" />
                  <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#CBD810]" />
                  <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#8ADFF0]" />
                </div>
                <div className="h-2.5 sm:h-3 w-24 sm:w-36 rounded-full bg-white/15 border border-white/15" />
                <div className="h-2 w-5 rounded-full bg-[#CBD810]/80" />
              </div>

              {/* Browser Canvas Content */}
              <div className="p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="h-2.5 sm:h-3 w-2/3 rounded-full bg-gradient-to-r from-white via-[#8ADFF0] to-[#CBD810]" />
                    <div className="h-2 w-1/2 rounded-full bg-white/25" />
                  </div>
                  <div className="h-7 w-14 sm:h-8 sm:w-20 rounded-full bg-[#CBD810] shadow-[0_6px_20px_rgba(203,216,16,0.45)]" />
                </div>

                {/* Sculptural Bento Wireframe Grid */}
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  <div className="col-span-2 h-16 sm:h-24 rounded-xl sm:rounded-2xl bg-gradient-to-br from-white/[0.14] to-white/[0.04] border border-white/20 p-2.5 sm:p-3 flex flex-col justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#CBD810]" />
                      <span className="h-1.5 w-12 rounded-full bg-white/50" />
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-white/30" />
                      <div className="h-1.5 w-4/5 rounded-full bg-white/20" />
                    </div>
                  </div>
                  <div className="h-16 sm:h-24 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#267242]/80 to-[#005E46]/70 border border-[#8ADFF0]/35 p-2 sm:p-2.5 flex flex-col justify-end">
                    <div className="flex items-end gap-1 h-10 sm:h-14">
                      <span className="w-1/3 h-[42%] rounded-t bg-white/80" />
                      <span className="w-1/3 h-[68%] rounded-t bg-[#8ADFF0]" />
                      <span className="w-1/3 h-[96%] rounded-t bg-[#CBD810]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* 2. AI AUTOMATION — Glowing 3D Neural Core Orb & Orbit Rings */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.12, ease: "easeOut" }}
          className="absolute left-[4%] sm:left-[9%] lg:left-[12%] top-[14%] sm:top-[12%] z-30"
        >
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, 10, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            className="relative h-24 w-24 sm:h-32 sm:w-32 lg:h-36 lg:w-36 flex items-center justify-center"
          >
            {/* Outer tilted orbital ring */}
            <motion.div
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-[#8ADFF0]/70"
              style={{
                transform: "rotateX(68deg) rotateY(-18deg)",
                boxShadow: "0 0 24px rgba(138,223,240,0.4)",
              }}
            >
              <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#CBD810] shadow-[0_0_12px_#CBD810]" />
            </motion.div>

            {/* Second orbital ring */}
            <div
              className="absolute inset-2 rounded-full border border-white/45"
              style={{ transform: "rotateX(-62deg) rotateY(22deg)" }}
            />

            {/* Glossy 3D Neural Glass Sphere */}
            <div
              className="relative h-14 w-14 sm:h-20 sm:w-20 rounded-full flex items-center justify-center"
              style={{
                background:
                  "radial-gradient(circle at 30% 26%, #ffffff 0%, #8ADFF0 26%, #267242 66%, #005E46 100%)",
                boxShadow:
                  "inset -6px -10px 20px rgba(0,40,28,0.55), inset 4px 4px 12px rgba(255,255,255,0.8), 0 22px 45px rgba(0,50,36,0.5)",
              }}
            >
              {/* Inner geometric AI prism SVG */}
              <svg viewBox="0 0 40 40" className="h-7 w-7 sm:h-9 sm:w-9 opacity-95">
                <polygon
                  points="20,4 34,13 34,27 20,36 6,27 6,13"
                  fill="none"
                  stroke="rgba(255,255,255,0.9)"
                  strokeWidth="1.5"
                />
                <polygon
                  points="20,9 29,25 11,25"
                  fill="rgba(203,216,16,0.28)"
                  stroke="rgba(255,255,255,0.95)"
                  strokeWidth="1.4"
                />
                <circle cx="20" cy="20" r="2.2" fill="#CBD810" />
              </svg>
            </div>
          </motion.div>
        </motion.div>

        {/* 3. MOBILE APPLICATIONS — Tilted 3D Smartphone */}
        <motion.div
          initial={{ opacity: 0, x: 24, y: 16 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.9, delay: 0.16, ease: "easeOut" }}
          className="absolute right-[5%] sm:right-[10%] lg:right-[12%] top-[16%] sm:top-[18%] z-30"
        >
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -12, 0] }}
            transition={{ duration: 5.8, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            className="w-[82px] sm:w-[116px] lg:w-[132px] rounded-[20px] sm:rounded-[26px] p-[2px]"
            style={{
              transform: "rotateY(-20deg) rotateX(10deg) rotateZ(6deg)",
              background:
                "linear-gradient(145deg, #ffffff 0%, #8ADFF0 38%, #03563E 88%, #CBD810 100%)",
              boxShadow:
                "0 30px 65px -12px rgba(0,40,28,0.68), 0 0 36px -8px rgba(138,223,240,0.45)",
            }}
          >
            <div className="rounded-[18px] sm:rounded-[24px] bg-gradient-to-b from-[#03563E] to-[#003b2c] p-2 sm:p-3 space-y-2 sm:space-y-2.5">
              {/* Dynamic Island */}
              <div className="mx-auto h-1.5 sm:h-2 w-8 sm:w-12 rounded-full bg-black/60 border border-white/15" />
              {/* App Hero Card */}
              <div className="rounded-xl bg-gradient-to-br from-[#267242] to-[#005E46] border border-[#8ADFF0]/35 p-2 sm:p-2.5 space-y-1.5 shadow-inner">
                <div className="h-1.5 w-8 rounded-full bg-[#CBD810]" />
                <div className="h-2.5 sm:h-3 w-12 rounded-full bg-white" />
              </div>
              {/* App List Rows */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.1] p-1.5 border border-white/15">
                  <span className="h-3 w-3 sm:h-4 sm:w-4 rounded-md bg-[#8ADFF0] shrink-0" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/45" />
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.1] p-1.5 border border-white/15">
                  <span className="h-3 w-3 sm:h-4 sm:w-4 rounded-md bg-[#CBD810] shrink-0" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/35" />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Foreground Parallax Layer (UI/UX Components & Digital Growth Pillars) */}
      <motion.div
        style={reduceMotion ? undefined : { x: fgX, y: fgY }}
        className="absolute inset-0"
      >
        {/* 4. UI/UX DESIGN — Glossy 3D Interface Component Card (Bottom-Left) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.22 }}
          className="hidden sm:block absolute left-[6%] lg:left-[10%] bottom-[8%] z-30"
        >
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
            className="w-44 lg:w-52 rounded-2xl border border-white/80 bg-white p-3 lg:p-3.5"
            style={{
              transform: "rotateY(16deg) rotateX(8deg) rotateZ(-3deg)",
              boxShadow:
                "0 26px 55px -12px rgba(0,40,28,0.55), inset 0 1px 1px rgba(255,255,255,1)",
            }}
          >
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#005E46] shadow-xs" />
                <span className="h-3 w-3 rounded-full bg-[#8ADFF0] shadow-xs" />
                <span className="h-3 w-3 rounded-full bg-[#CBD810] shadow-xs" />
              </div>
              <div className="h-4 w-8 rounded-full bg-[#005E46] p-0.5 flex justify-end items-center">
                <span className="h-3 w-3 rounded-full bg-[#CBD810] shadow-xs" />
              </div>
            </div>
            {/* Vector Bezier Curve Preview */}
            <div className="rounded-xl bg-[#005E46]/5 border border-[#005E46]/15 p-2">
              <svg viewBox="0 0 120 34" className="w-full h-7">
                <path
                  d="M 8 26 C 36 4, 72 30, 112 8"
                  fill="none"
                  stroke="#005E46"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="8" cy="26" r="3" fill="#ffffff" stroke="#005E46" strokeWidth="2" />
                <circle cx="112" cy="8" r="3.2" fill="#CBD810" stroke="#005E46" strokeWidth="1.5" />
              </svg>
            </div>
          </motion.div>
        </motion.div>

        {/* 5. DIGITAL GROWTH — 3D Ascending Pillars & Peak Node (Bottom-Right) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.28 }}
          className="hidden sm:block absolute right-[7%] lg:right-[11%] bottom-[6%] z-30"
        >
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, 8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="rounded-2xl border border-white/30 bg-gradient-to-br from-[#03563E]/95 to-[#005E46]/95 backdrop-blur-xl px-4 py-3.5"
            style={{
              transform: "rotateY(-15deg) rotateX(10deg) rotateZ(2deg)",
              boxShadow:
                "0 28px 60px -14px rgba(0,40,28,0.65), inset 0 1px 1px rgba(255,255,255,0.35)",
            }}
          >
            <div className="flex items-end gap-2 h-14 w-28">
              <div
                className="w-1/4 h-[38%] rounded-lg"
                style={{
                  background: "linear-gradient(180deg, #267242 0%, #03563E 100%)",
                  boxShadow: "inset 0 1px 1px rgba(255,255,255,0.45)",
                }}
              />
              <div
                className="w-1/4 h-[58%] rounded-lg"
                style={{
                  background: "linear-gradient(180deg, #8ADFF0 0%, #267242 100%)",
                  boxShadow: "inset 0 1px 1px rgba(255,255,255,0.6)",
                }}
              />
              <div
                className="w-1/4 h-[78%] rounded-lg"
                style={{
                  background: "linear-gradient(180deg, #CBD810 0%, #267242 100%)",
                  boxShadow: "inset 0 1px 1px rgba(255,255,255,0.7)",
                }}
              />
              <div
                className="w-1/4 h-full rounded-lg relative"
                style={{
                  background: "linear-gradient(180deg, #ffffff 0%, #8ADFF0 100%)",
                  boxShadow: "inset 0 1px 2px rgba(255,255,255,1), 0 0 22px rgba(203,216,16,0.55)",
                }}
              >
                <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-[#CBD810] shadow-[0_0_10px_#CBD810]" />
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* 6. CREATIVE BRANDING — Glossy Ceramic Cube/Prism Accent */}
        <motion.div
          animate={reduceMotion ? undefined : { y: [0, 10, 0], rotate: [18, 28, 18] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
          className="hidden md:block absolute left-[25%] top-[6%] h-10 w-10 rounded-xl border border-white/80"
          style={{
            background: "linear-gradient(135deg, #ffffff 0%, #8ADFF0 55%, #CBD810 100%)",
            boxShadow: "0 20px 40px rgba(0,50,36,0.4), inset 0 2px 3px rgba(255,255,255,1)",
          }}
        />
      </motion.div>
    </div>
  );
}
