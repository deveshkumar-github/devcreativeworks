import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/site/Hero";
import { LogoMarquee } from "@/components/site/LogoMarquee";
import { StackingFeatureSections } from "@/components/site/StackingFeatureSections";
import { About } from "@/components/site/About";
import { Work } from "@/components/site/Work";
import { Process } from "@/components/site/Process";
import { WhyUs } from "@/components/site/WhyUs";
import { Testimonials } from "@/components/site/Testimonials";
import { VisionSection } from "@/components/site/VisionSection";
import { Contact } from "@/components/site/Contact";
import { BookConsultation } from "@/components/site/BookConsultation";
import { WhatsAppFab } from "@/components/site/WhatsAppFab";
import { ComingSoonView } from "@/components/site/ComingSoonView";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "@/lib/site-settings.functions";
import {
  DEFAULT_STACKING_SECTIONS,
  getPublishedStackingSections,
} from "@/lib/stacking-sections.functions";

export const Route = createFileRoute("/")({
  loader: async () => {
    const [settings, stackingSections] = await Promise.all([
      getSiteSettings().catch(() => DEFAULT_SITE_SETTINGS),
      getPublishedStackingSections().catch(() => DEFAULT_STACKING_SECTIONS),
    ]);
    return { settings, stackingSections };
  },
  head: () => ({
    meta: [
      { title: "Dev Creative Works — Build the Future of Your Business" },
      {
        name: "description",
        content:
          "From websites to branding, social media and content — we help businesses establish a strong digital presence.",
      },
      { property: "og:title", content: "Dev Creative Works" },
      {
        property: "og:description",
        content: "Websites, branding and content for growing businesses across India.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const loaderData = Route.useLoaderData();
  const initialSettings = loaderData?.settings ?? DEFAULT_SITE_SETTINGS;
  const initialStacking = loaderData?.stackingSections ?? DEFAULT_STACKING_SECTIONS;
  const fetchSettings = useServerFn(getSiteSettings);
  const { data: settings } = useQuery({
    queryKey: ["site-settings"],
    queryFn: () => fetchSettings(),
    initialData: initialSettings,
    staleTime: 10000,
  });

  if (settings?.comingSoonEnabled) {
    return <ComingSoonView settings={settings} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header overlay />
      <main>
        <Hero />
        <LogoMarquee />
        <StackingFeatureSections initialSections={initialStacking} />
        <About />
        <VisionSection visionImageUrl={settings?.visionImageUrl} />
        <Work />
        <Process />
        <WhyUs />
        <Testimonials />
        <BookConsultation />
        <Contact />
      </main>
      <Footer />
      <WhatsAppFab />
    </div>
  );
}
