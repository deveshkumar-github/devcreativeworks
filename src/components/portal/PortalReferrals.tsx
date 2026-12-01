import { RewardsComingSoon } from "@/components/refer/RewardsComingSoon";

export function PortalReferrals(_props: {
  portalUid: string;
  fallbackCode: string;
  fallbackCreatedAt: string;
}) {
  return <RewardsComingSoon variant="portal" />;
}
