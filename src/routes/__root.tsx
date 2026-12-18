import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { AutoDeployRefresh } from "../components/site/AutoDeployRefresh";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "../lib/site-settings.functions";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const normalizedError = error instanceof Error ? error : new Error(String(error));
  console.error(normalizedError);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(normalizedError, { boundary: "tanstack_root_error_component" });
  }, [normalizedError]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData({
        queryKey: ["site-settings"],
        queryFn: () => getSiteSettings(),
        staleTime: 60_000,
      });
    } catch {
      context.queryClient.setQueryData(["site-settings"], DEFAULT_SITE_SETTINGS);
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#1565d8" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "mobile-web-app-capable", content: "yes" },
      { title: "Dev Creative Works — Build the Future of Your Business" },
      {
        name: "description",
        content:
          "Websites, branding, social media and digital design for growing businesses across India.",
      },
      { name: "author", content: "Dev Creative Works" },
      { property: "og:title", content: "Dev Creative Works — Build the Future of Your Business" },
      {
        property: "og:description",
        content:
          "Websites, branding, social media and digital design for growing businesses across India.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Dev Creative Works — Build the Future of Your Business" },
      {
        name: "twitter:description",
        content:
          "Websites, branding, social media and digital design for growing businesses across India.",
      },
      {
        property: "og:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/2b2398d9-e958-4c62-af20-667af0571e52/id-preview-f35ad502--1801e77c-eddb-4000-96b3-58bfad6f2468.lovable.app-1781069736571.png",
      },
      {
        name: "twitter:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/2b2398d9-e958-4c62-af20-667af0571e52/id-preview-f35ad502--1801e77c-eddb-4000-96b3-58bfad6f2468.lovable.app-1781069736571.png",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700;800&family=Sofia+Sans:wght@500;600;700;800;900&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <AutoDeployRefresh />
      <Toaster
        position="top-center"
        closeButton
        icons={{
          success: <CheckCircle2 className="h-5 w-5 text-[#005E46]" />,
          error: <AlertCircle className="h-5 w-5 text-rose-600" />,
          info: <Info className="h-5 w-5 text-[#071B36]" />,
        }}
        toastOptions={{
          classNames: {
            toast:
              "group flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md px-4 py-3.5 text-[#071B36] shadow-[0_20px_50px_-14px_rgba(7,27,54,0.22)] font-sans",
            title: "text-sm font-semibold tracking-tight text-[#071B36]",
            description: "text-xs text-slate-500",
            success: "!border-emerald-200 !bg-emerald-50/95 !text-[#03563E]",
            error: "!border-rose-200 !bg-rose-50/95 !text-rose-900",
            warning: "!border-amber-200 !bg-amber-50/95 !text-amber-900",
            closeButton:
              "!border-slate-200 !bg-white !text-slate-500 hover:!bg-slate-100 hover:!text-slate-800",
          },
        }}
      />
    </QueryClientProvider>
  );
}
