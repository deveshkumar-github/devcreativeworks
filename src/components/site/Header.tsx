import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useSiteLogo } from "@/lib/use-site-logo";

const NAV_LINKS = [
  { label: "Solutions", href: "/#solutions" },
  { label: "Our Work", href: "/#work" },
  { label: "Process", href: "/#process" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export function Header({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const siteLogoUrl = useSiteLogo();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`${
        overlay ? "fixed inset-x-0 top-0" : "sticky top-0"
      } z-50 w-full px-3 sm:px-6 transition-all duration-300 pointer-events-none ${
        scrolled ? "pt-2.5 sm:pt-3" : "pt-3.5 sm:pt-5"
      }`}
    >
      <div
        className={`pointer-events-auto mx-auto max-w-7xl rounded-2xl lg:rounded-full border border-slate-900/10 bg-white/95 backdrop-blur-md transition-all duration-300 ${
          scrolled
            ? "shadow-[0_18px_45px_-14px_rgba(7,27,54,0.24)]"
            : "shadow-[0_10px_32px_-14px_rgba(7,27,54,0.18)]"
        }`}
      >
        <div className="h-14 sm:h-16 px-3.5 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
          {/* Left: DCW Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src={siteLogoUrl}
              alt="Dev Creative Works"
              className="h-8 w-8 sm:h-9 sm:w-9 object-contain rounded-lg transition-transform duration-200 group-hover:scale-105"
            />
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-sans font-extrabold tracking-tight text-[#071B36] text-sm sm:text-base">
                DEV CREATIVE WORKS
              </span>
              <span className="hidden xl:inline-block rounded-full bg-[#005E46]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#005E46]">
                DCW
              </span>
            </div>
          </Link>

          {/* Center: Navigation Links */}
          <nav
            className="hidden lg:flex items-center gap-0.5 rounded-full bg-slate-100/70 p-1 border border-slate-200/60"
            aria-label="Primary"
          >
            {NAV_LINKS.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#071B36]/80 hover:bg-white hover:text-[#005E46] hover:shadow-2xs transition-all"
              >
                {n.label}
              </a>
            ))}
          </nav>

          {/* Right: CTAs */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <a
              href="/#book"
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#071B36] hover:border-[#005E46]/40 hover:text-[#005E46] transition-colors"
            >
              Let&apos;s Talk
            </a>
            <a
              href="/#contact"
              className="group inline-flex items-center justify-center gap-1.5 rounded-full bg-[#071B36] text-white px-4 py-2 text-xs font-semibold shadow-xs hover:bg-[#005E46] active:scale-95 transition-all"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#CBD810]" />
              Start a Project
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>

          {/* Mobile Toggle */}
          <button
            type="button"
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#071B36] hover:bg-slate-100 transition-colors"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="lg:hidden overflow-hidden border-t border-slate-200/70"
            >
              <nav className="flex flex-col gap-1 px-4 pb-4 pt-2.5" aria-label="Mobile navigation">
                {NAV_LINKS.map((n) => (
                  <a
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[#071B36] hover:bg-[#F7F9F8] hover:text-[#005E46] transition-colors"
                  >
                    {n.label}
                  </a>
                ))}
                <div className="mt-2 pt-3 border-t border-slate-200/70 grid grid-cols-2 gap-2">
                  <a
                    href="/#book"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-[#071B36] hover:bg-slate-50 transition-colors"
                  >
                    Let&apos;s Talk
                  </a>
                  <a
                    href="/#contact"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#071B36] text-white text-sm font-semibold hover:bg-[#005E46] transition-colors"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#CBD810]" />
                    Start a Project
                  </a>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
