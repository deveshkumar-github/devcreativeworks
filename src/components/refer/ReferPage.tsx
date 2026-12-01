import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { RewardsComingSoon } from "@/components/refer/RewardsComingSoon";

export function ReferPage(_props: { code?: string }) {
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
