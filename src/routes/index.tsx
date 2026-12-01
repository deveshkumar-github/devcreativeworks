import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/site/Hero";
import { LogoMarquee } from "@/components/site/LogoMarquee";
import { About } from "@/components/site/About";
import { Services } from "@/components/site/Services";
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

export const Route = createFileRoute("/")({
  loader: () => getSiteSettings(),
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
  const initialSettings = Route.useLoaderData() ?? DEFAULT_SITE_SETTINGS;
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
      <Header />
      <main>
        <Hero />
        <LogoMarquee />
        <About />
        <VisionSection />
        <Services />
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
