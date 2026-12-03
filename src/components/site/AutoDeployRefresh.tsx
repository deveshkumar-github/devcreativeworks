import { useEffect, useRef } from "react";
import { toast } from "sonner";

const VERSION_CHECK_INTERVAL_MS = 30_000;
const RELOAD_COOLDOWN_MS = 60_000;
const RELOAD_GUARD_KEY = "dcw_auto_refresh_target";

function canTriggerReloadForBuild(targetBuildId: string): boolean {
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (raw) {
      const [lastBuildId, lastTsStr] = raw.split(":");
      const lastTs = Number(lastTsStr);
      if (
        lastBuildId === targetBuildId &&
        Number.isFinite(lastTs) &&
        Date.now() - lastTs < RELOAD_COOLDOWN_MS
      ) {
        return false;
      }
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, `${targetBuildId}:${Date.now()}`);
    return true;
  } catch {
    return true;
  }
}

/**
 * Watches `/version.json` and Vite preload failures in production so open tabs
 * automatically reload whenever a new deployment is pushed.
 */
export function AutoDeployRefresh() {
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD || typeof __APP_BUILD_ID__ !== "string" || !__APP_BUILD_ID__) {
      return;
    }

    let disposed = false;

    const triggerReload = (targetBuildId: string, immediate = false) => {
      if (disposed || reloadingRef.current) return;
      if (!canTriggerReloadForBuild(targetBuildId)) return;
      reloadingRef.current = true;

      if (immediate) {
        window.location.reload();
        return;
      }

      toast.info("New update pushed — refreshing...", { duration: 1500 });
      window.setTimeout(() => {
        window.location.reload();
      }, 700);
    };

    const checkForNewDeployment = async () => {
      if (
        disposed ||
        reloadingRef.current ||
        document.visibilityState !== "visible" ||
        navigator.onLine === false
      ) {
        return;
      }

      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: "no-store",
          headers: {
            "cache-control": "no-cache",
            pragma: "no-cache",
          },
        });
        if (!res.ok) return;
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) return;

        const data = (await res.json()) as { buildId?: unknown };
        if (
          typeof data?.buildId === "string" &&
          data.buildId &&
          data.buildId !== __APP_BUILD_ID__
        ) {
          triggerReload(data.buildId);
        }
      } catch {
        // Ignore transient network errors while polling deployment version
      }
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkForNewDeployment();
      }
    };

    const onPreloadError = () => {
      triggerReload(`preload-${Date.now()}`, true);
    };

    const initialTimer = window.setTimeout(() => {
      void checkForNewDeployment();
    }, 5_000);

    const intervalId = window.setInterval(() => {
      void checkForNewDeployment();
    }, VERSION_CHECK_INTERVAL_MS);

    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);
    window.addEventListener("online", onVisibilityOrFocus);
    window.addEventListener("vite:preloadError", onPreloadError);

    return () => {
      disposed = true;
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
      window.removeEventListener("online", onVisibilityOrFocus);
      window.removeEventListener("vite:preloadError", onPreloadError);
    };
  }, []);

  return null;
}
