import { useEffect, useState, type ReactNode } from "react";
import { Eye, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useSiteSettings } from "@/lib/use-site-logo";

/**
 * Multi-layered client portal capture protection wrapper (controlled by Admin `screenshotProtectionEnabled`):
 * - Masks & blurs portal content immediately on window blur, tab switch, or capture hotkeys
 * - Blocks right-click context menu, drag-saving images, text copy/cut (outside form inputs), and print/PDF
 * - Overlays a subtle non-intrusive traceable watermark across the workspace
 */
export function PortalCaptureGuard({
  portalLabel = "Client Portal",
  children,
}: {
  portalLabel?: string;
  children: ReactNode;
}) {
  const { screenshotProtectionEnabled } = useSiteSettings();
  const [obscured, setObscured] = useState(false);
  const [manualLock, setManualLock] = useState(false);

  useEffect(() => {
    if (!screenshotProtectionEnabled) {
      setObscured(false);
      setManualLock(false);
      return;
    }

    const activateViolationShield = (reason: string) => {
      setObscured(true);
      setManualLock(true);
      toast.error(reason, { id: "portal-capture-blocked" });
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText("").catch(() => {});
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        setObscured(true);
      } else if (!manualLock) {
        setObscured(false);
      }
    };

    const onBlur = () => {
      setObscured(true);
    };

    const onFocus = () => {
      if (!manualLock && !document.hidden) {
        setObscured(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      if (e.key === "PrintScreen") {
        e.preventDefault();
        activateViolationShield("Screenshots are disabled in the Client Portal.");
        return;
      }

      if (ctrlOrMeta && key === "p") {
        e.preventDefault();
        activateViolationShield("Printing & PDF capture are disabled in the Client Portal.");
        return;
      }

      if (ctrlOrMeta && key === "s") {
        e.preventDefault();
        activateViolationShield("Saving portal pages is disabled.");
        return;
      }

      if (ctrlOrMeta && e.shiftKey && ["s", "3", "4", "5", "i", "c", "j"].includes(key)) {
        e.preventDefault();
        activateViolationShield("Screen capture & inspect shortcuts are restricted.");
        return;
      }

      if ((ctrlOrMeta && key === "u") || e.key === "F12") {
        e.preventDefault();
        activateViolationShield("Source inspection is disabled in the Client Portal.");
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        activateViolationShield("Screenshots are disabled in the Client Portal.");
      }
    };

    const onBeforePrint = (e: Event) => {
      e.preventDefault?.();
      activateViolationShield("Printing & PDF capture are disabled in the Client Portal.");
    };

    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("beforeprint", onBeforePrint);

    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("beforeprint", onBeforePrint);
    };
  }, [manualLock, screenshotProtectionEnabled]);

  if (!screenshotProtectionEnabled) {
    return <>{children}</>;
  }

  const isInputTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  };

  return (
    <>
      <div
        className="portal-protected relative min-h-screen"
        onContextMenu={(e) => {
          if (!isInputTarget(e.target)) e.preventDefault();
        }}
        onDragStart={(e) => e.preventDefault()}
        onCopy={(e) => {
          if (!isInputTarget(e.target)) {
            e.preventDefault();
            toast.error("Copying protected portal content is disabled.", {
              id: "portal-copy-blocked",
            });
          }
        }}
        onCut={(e) => {
          if (!isInputTarget(e.target)) e.preventDefault();
        }}
      >
        {/* Content (blurred when obscured) */}
        <div
          className={`transition duration-150 ${
            obscured ? "blur-xl brightness-[0.2] pointer-events-none select-none" : ""
          }`}
        >
          {children}
        </div>

        {/* Subtle Non-Intrusive Deterrent Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none fixed inset-0 z-[45] overflow-hidden opacity-[0.04]"
        >
          <div className="grid h-[140%] w-[140%] -translate-x-[15%] -translate-y-[15%] -rotate-24 grid-cols-3 gap-12 place-items-center">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-slate-900 whitespace-nowrap"
              >
                PROTECTED · DEV CREATIVE WORKS · {portalLabel}
              </div>
            ))}
          </div>
        </div>

        {/* Opaque Privacy Shield Overlay on Blur / Capture Attempt */}
        {obscured && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl px-4 text-center text-white">
            <div className="max-w-sm rounded-3xl border border-white/15 bg-slate-900/90 p-7 shadow-2xl space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-400/30 text-rose-400">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                  <ShieldCheck className="h-3 w-3" /> Screen Capture Protection
                </div>
                <h2 className="text-lg font-bold text-white">Protected Client Workspace</h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  Screenshots, screen capture, and unverified background viewing are restricted on
                  Dev Creative Works Client Portal pages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setManualLock(false);
                  setObscured(false);
                }}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 transition"
              >
                <Eye className="h-4 w-4" /> Resume Viewing Portal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Shown only if print/PDF is triggered via browser menu */}
      <div className="portal-print-blocked">
        <h2>Protected Client Portal</h2>
        <p>
          Screenshots, printing, and PDF export are disabled for Dev Creative Works Client Portal
          pages.
        </p>
      </div>
    </>
  );
}
