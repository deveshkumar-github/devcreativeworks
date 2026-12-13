import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Hero3DEnvironment } from "./Hero3DEnvironment";
import { AnimatedIndiaSvg } from "./IndiaMapSvg";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,#8ADFF0_0%,#5EC6C9_18%,#267242_46%,#03563E_74%,#005E46_100%)] text-white">
      {/* Subtle atmospheric sky-to-landscape lighting */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <motion.div
          animate={{ opacity: [0.55, 0.8, 0.55], scale: [1, 1.05, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-28 left-1/2 -translate-x-1/2 h-[380px] w-[920px] rounded-full bg-[#8ADFF0]/70 blur-[120px]"
        />
        <div className="absolute top-[36%] -left-32 h-[380px] w-[420px] rounded-full bg-[#267242]/55 blur-[110px]" />
        <div className="absolute top-[34%] -right-32 h-[400px] w-[420px] rounded-full bg-[#03563E]/65 blur-[120px]" />
        {/* Soft lower emerald vignette for crisp white typography contrast */}
        <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#005E46] via-[#03563E]/80 to-transparent" />
      </div>

      {/* Upper + Middle: 3D Floating Environment */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 lg:pt-32">
        <Hero3DEnvironment />

        {/* Lower: Asymmetric Two-Column Hero Content */}
        <div className="relative z-20 mt-4 sm:mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          {/* LEFT SIDE — Main Headline */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <h1 className="font-serif text-[2.85rem] sm:text-6xl md:text-7xl lg:text-[5rem] xl:text-[5.75rem] font-normal leading-[0.98] tracking-[-0.02em] text-white drop-shadow-[0_4px_24px_rgba(0,40,28,0.28)]">
              Scaling Businesses
              <br />
              <span className="italic inline-flex flex-wrap items-center">
                Across Bharat
                <AnimatedIndiaSvg />
                <span className="ml-1.5 sm:ml-2">!</span>
              </span>
            </h1>
            <p className="mt-5 sm:mt-6 text-base sm:text-lg text-white/90 max-w-xl leading-relaxed">
              We design, develop and build digital experiences that help businesses innovate,
              connect and grow.
            </p>
          </motion.div>

          {/* RIGHT SIDE — Description & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.14, ease: "easeOut" }}
            className="lg:col-span-5 lg:pb-1 flex flex-col items-start"
          >
            <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-md">
              Your partner for websites, branding, software, AI-powered solutions and everything
              digital.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              <a
                href="#contact"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#CBD810] text-black px-6 py-3.5 text-sm font-semibold shadow-[0_14px_34px_-10px_rgba(203,216,16,0.5)] hover:bg-[#d7e515] hover:-translate-y-0.5 transition-all"
              >
                Start a Project
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>

              <a
                href="#work"
                className="group inline-flex items-center gap-2.5 rounded-full bg-white text-black px-6 py-3.5 text-sm font-semibold shadow-[0_14px_34px_-10px_rgba(0,0,0,0.22)] hover:bg-white/90 hover:-translate-y-0.5 transition-all"
              >
                Explore Our Work
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Curved White Transition Section at Bottom of First Viewport */}
      <div
        aria-hidden="true"
        className="relative z-10 mt-14 sm:mt-16 lg:mt-20 h-10 sm:h-14 lg:h-16 bg-white rounded-t-[36px] sm:rounded-t-[56px] lg:rounded-t-[72px] shadow-[0_-24px_60px_-15px_rgba(0,40,28,0.28)]"
      />
    </section>
  );
}
