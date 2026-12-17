import { ArrowUpRight, Instagram, Linkedin, Mail, MessageCircle } from "lucide-react";
import { useSiteLogo } from "@/lib/use-site-logo";

export function Footer() {
  const siteLogoUrl = useSiteLogo();

  return (
    <footer className="mx-3 sm:mx-6 mb-6 mt-8 overflow-hidden rounded-[32px] sm:rounded-[40px] bg-[#071B36] text-white relative">
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#005E46]/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#CBD810]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-6 sm:px-10 pt-14 sm:pt-16 pb-10">
        {/* Top Editorial Banner */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-white/10 pb-12">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#CBD810]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#CBD810]" />
              Dev Creative Works
            </div>
            <h3 className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
              You Progress.{" "}
              <span className="font-serif italic font-normal text-[#CBD810]">
                The Nation Follows.
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/#book"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#CBD810] px-6 text-sm font-semibold text-[#071B36] transition hover:brightness-105 active:scale-95"
            >
              Book a Consultation
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="/client-portal"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Client Portal
            </a>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={siteLogoUrl}
                alt="Dev Creative Works"
                className="h-10 w-10 object-contain bg-white rounded-xl p-1"
              />
              <div>
                <div className="font-bold text-lg tracking-tight text-white">
                  Dev Creative Works
                </div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-white/50">
                  Digital Creative &amp; Tech Agency
                </div>
              </div>
            </div>
            <p className="text-white/70 max-w-sm text-sm leading-relaxed">
              Building digital identities, websites, software, and AI-powered experiences for
              businesses, schools, temples, and entrepreneurs across India.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50 mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <a href="/#about" className="hover:text-[#CBD810] transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="/#work" className="hover:text-[#CBD810] transition-colors">
                  Our Work
                </a>
              </li>
              <li>
                <a href="/#testimonials" className="hover:text-[#CBD810] transition-colors">
                  Testimonials
                </a>
              </li>
              <li>
                <a href="/#book" className="hover:text-[#CBD810] transition-colors">
                  Schedule Call
                </a>
              </li>
              <li>
                <a href="/#contact" className="hover:text-[#CBD810] transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50 mb-4">
              Portals
            </h4>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <a href="/client-portal" className="hover:text-[#CBD810] transition-colors">
                  Client Portal
                </a>
              </li>
              <li>
                <a href="/refer" className="hover:text-[#CBD810] transition-colors">
                  Refer &amp; Earn
                </a>
              </li>
              <li>
                <a href="/admin" className="hover:text-[#CBD810] transition-colors">
                  Admin Console
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50 mb-4">
              Connect
            </h4>
            <div className="flex gap-2.5 mb-4">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="h-10 w-10 rounded-full border border-white/15 bg-white/5 hover:border-[#CBD810] hover:bg-[#CBD810] hover:text-[#071B36] flex items-center justify-center transition-all"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="h-10 w-10 rounded-full border border-white/15 bg-white/5 hover:border-[#CBD810] hover:bg-[#CBD810] hover:text-[#071B36] flex items-center justify-center transition-all"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://wa.me/917013906671"
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="h-10 w-10 rounded-full border border-white/15 bg-white/5 hover:border-[#CBD810] hover:bg-[#CBD810] hover:text-[#071B36] flex items-center justify-center transition-all"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
            <a
              href="mailto:hello@devcreativeworks.in"
              className="inline-flex items-center gap-2 text-xs text-white/70 hover:text-[#CBD810] transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              hello@devcreativeworks.in
            </a>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <p>© {new Date().getFullYear()} Dev Creative Works. All rights reserved.</p>
          <p className="font-medium text-white/60">Crafted across Bharat</p>
        </div>
      </div>
    </footer>
  );
}
