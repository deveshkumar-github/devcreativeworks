import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSiteLogo } from "@/lib/use-site-logo";

const nav = [
  { label: "Services", href: "/#services" },
  { label: "Solutions", href: "/#solutions" },
  { label: "Our Work", href: "/#work" },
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
        className={`pointer-events-auto mx-auto max-w-7xl rounded-2xl lg:rounded-full border border-black/10 transition-all duration-300 ${
          scrolled
            ? "bg-white shadow-[0_20px_50px_-14px_rgba(0,0,0,0.28)]"
            : "bg-white shadow-[0_14px_38px_-14px_rgba(0,0,0,0.22)]"
        }`}
      >
        <div className="h-14 sm:h-16 px-3.5 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
          {/* Left: DCW Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src={siteLogoUrl}
              alt="Dev Creative Works"
              className="h-8 w-8 sm:h-10 sm:w-10 object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-sans font-extrabold tracking-tight text-black text-sm sm:text-base">
                DEV CREATIVE WORKS
              </span>
              <span className="hidden xl:inline-block text-[10px] font-bold uppercase tracking-widest text-[#005E46]">
                DCW
              </span>
            </div>
          </Link>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-full px-3.5 py-1.5 text-sm font-medium text-black hover:bg-black/5 transition-colors"
              >
                {n.label}
              </a>
            ))}
          </nav>

          {/* Right: CTAs */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <a
              href="/#book"
              className="rounded-full px-4 py-2 text-sm font-medium text-black hover:bg-black/5 transition-colors"
            >
              Let&apos;s Talk
            </a>
            <a
              href="/#contact"
              className="inline-flex items-center justify-center rounded-full bg-black text-white px-5 py-2 text-sm font-semibold shadow-xs hover:bg-neutral-800 hover:-translate-y-0.5 transition-all"
            >
              Start a Project
            </a>
          </div>

          {/* Mobile Toggle */}
          <button
            type="button"
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl text-black hover:bg-black/5 transition-colors"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {open && (
          <div className="lg:hidden border-t border-black/10 px-4 pb-4 pt-2">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {nav.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-black hover:bg-black/5 transition-colors"
                >
                  {n.label}
                </a>
              ))}
              <div className="mt-2 pt-3 border-t border-black/10 grid grid-cols-2 gap-2">
                <a
                  href="/#book"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-black/15 bg-white text-sm font-medium text-black hover:bg-black/5 transition-colors"
                >
                  Let&apos;s Talk
                </a>
                <a
                  href="/#contact"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-black text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
                >
                  Start a Project
                </a>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
