import { useRef } from "react";
import mapAsset from "@/assets/india-map.png.asset.json";
import { Sparkles } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

export function VisionSection({ visionImageUrl }: { visionImageUrl?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = !!useReducedMotion();
  const displayImage = visionImageUrl?.trim() || mapAsset.url;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const textParallaxY = useTransform(scrollYProgress, [0, 0.48, 1], [28, 0, -14]);
  const imageParallaxY = useTransform(scrollYProgress, [0, 0.48, 1], [44, 0, -26]);
  const imageParallaxScale = useTransform(scrollYProgress, [0, 0.45, 1], [0.91, 1, 1.03]);

  return (
    <section ref={sectionRef} id="vision" className="py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-[1500px] rounded-[28px] sm:rounded-[40px] py-10 sm:py-12 lg:py-14 px-6 sm:px-10 lg:px-14 overflow-hidden bg-[linear-gradient(145deg,#022c22_0%,#005E46_42%,#03563E_74%,#071B36_100%)] text-white shadow-[0_24px_70px_-20px_rgba(2,44,34,0.35)]">
        {/* Atmospheric Motion Graphics Glows */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <motion.div
            animate={reduceMotion ? undefined : { opacity: [0.35, 0.6, 0.35], scale: [1, 1.08, 1] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-28 -right-24 h-[420px] w-[420px] rounded-full bg-[#8ADFF0]/25 blur-[130px]"
          />
          <motion.div
            animate={
              reduceMotion ? undefined : { opacity: [0.25, 0.45, 0.25], scale: [1, 1.06, 1] }
            }
            transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full bg-[#CBD810]/20 blur-[130px]"
          />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
              backgroundSize: "52px 52px",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT COLUMN — Staggered Scroll Reveal + Parallax */}
          <motion.div
            style={reduceMotion ? undefined : { y: textParallaxY }}
            className="lg:col-span-5 space-y-4"
          >
            <motion.span
              initial={reduceMotion ? undefined : { opacity: 0, y: 16 }}
              whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 backdrop-blur-sm px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8ADFF0]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#CBD810]" /> Our vision
            </motion.span>

            <motion.h2
              initial={reduceMotion ? undefined : { opacity: 0, y: 20 }}
              whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
              className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.06] tracking-tight text-white"
            >
              Every business{" "}
              <span className="font-serif italic font-normal text-[#CBD810]">online.</span>
            </motion.h2>

            <motion.p
              initial={reduceMotion ? undefined : { opacity: 0, y: 20 }}
              whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, delay: 0.16, ease: "easeOut" }}
              className="text-base sm:text-lg text-white/85 leading-relaxed max-w-xl"
            >
              Imagine every local business, temple, startup, school and entrepreneur having a
              professional digital presence. That&apos;s the future we&apos;re building — one brand
              at a time.
            </motion.p>

            <motion.div
              initial={reduceMotion ? undefined : { opacity: 0, y: 20, scale: 0.97 }}
              whileInView={reduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, delay: 0.24, ease: "easeOut" }}
              className="pt-2"
            >
              <div className="inline-flex flex-wrap items-baseline gap-x-2.5 gap-y-1 rounded-2xl border border-white/15 bg-white/[0.07] backdrop-blur-md px-5 py-3.5 shadow-sm">
                <span className="text-lg sm:text-xl font-semibold text-white">You Progress.</span>
                <span className="font-serif italic text-2xl sm:text-3xl font-normal text-[#CBD810]">
                  The Nation Follows.
                </span>
              </div>
            </motion.div>
          </motion.div>

          {/* RIGHT COLUMN — Scroll-Driven Scale & Parallax Visual */}
          <motion.div
            style={reduceMotion ? undefined : { y: imageParallaxY, scale: imageParallaxScale }}
            className="lg:col-span-7 relative flex justify-center"
          >
            {/* Orbiting Motion Ring Behind Visual */}
            {!reduceMotion && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
                className="pointer-events-none absolute -inset-4 sm:-inset-6 rounded-full border border-dashed border-[#8ADFF0]/25"
                aria-hidden="true"
              />
            )}

            <motion.img
              src={displayImage}
              alt="Every business online across Bharat"
              loading="lazy"
              decoding="async"
              initial={reduceMotion ? undefined : { opacity: 0, y: 24 }}
              whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
              transition={{
                opacity: { duration: 0.65, ease: "easeOut" },
                y: { duration: 6, repeat: Infinity, ease: "easeInOut" },
              }}
              className="relative w-full max-w-xl h-auto max-h-[360px] sm:max-h-[420px] object-contain drop-shadow-[0_24px_55px_rgba(0,18,12,0.55)] block"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
