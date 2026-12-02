import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import logoAsset from "@/assets/dev-logo.png.asset.json";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings,
  type SiteSettings,
} from "@/lib/site-settings.functions";

/** Shared site settings query seeded from root SSR loader. */
export function useSiteSettings(): SiteSettings {
  const fetchSite = useServerFn(getSiteSettings);
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: () => fetchSite(),
    placeholderData: DEFAULT_SITE_SETTINGS,
    staleTime: 60_000,
  });
  return data ?? DEFAULT_SITE_SETTINGS;
}

/** Returns the custom uploaded Main Website Logo URL from site settings, falling back to the bundled logo asset. */
export function useSiteLogo(): string {
  const settings = useSiteSettings();
  return settings.logoUrl || logoAsset.url;
}
