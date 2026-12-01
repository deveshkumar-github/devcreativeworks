import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { RewardsComingSoon } from "@/components/refer/RewardsComingSoon";

export const Route = createFileRoute("/refer/dashboard")({
  head: () => ({
    meta: [
      { title: "Referral Portal — More Rewards Coming Soon | Dev Creative Works" },
      {
        name: "description",
        content:
          "More Referral Rewards Coming Soon at Dev Creative Works. Bigger milestones and exclusive partner perks are on the way.",
      },
      { property: "og:title", content: "Referral Portal — More Rewards Coming Soon" },
      {
        property: "og:description",
        content: "More referral rewards and milestone perks coming soon.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardRoute,
});

function DashboardRoute() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAFF]">
      <Header />
      <main className="flex-1 flex flex-col justify-center">
        <RewardsComingSoon variant="page" />
      </main>
      <Footer />
    </div>
  );
}
