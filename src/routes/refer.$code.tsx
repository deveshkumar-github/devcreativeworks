import { createFileRoute } from "@tanstack/react-router";
import { resolveReferralCode } from "@/lib/referral.functions";
import { ReferralRegistrationPortal } from "@/components/refer/ReferralRegistrationPortal";

export const Route = createFileRoute("/refer/$code")({
  loader: async ({ params }) => {
    const resolved = await resolveReferralCode({ data: { code: params.code } });
    return { resolved };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.resolved?.valid
          ? `Invited by ${loaderData.resolved.referrerClientName} — Dev Creative Works`
          : "Business Referral Registration — Dev Creative Works",
      },
      {
        name: "description",
        content:
          "Register your business enquiry via referral and get tailored digital solutions from Dev Creative Works.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ReferCodePage,
});

function ReferCodePage() {
  const { code } = Route.useParams();
  const { resolved } = Route.useLoaderData();
  return <ReferralRegistrationPortal code={code} resolved={resolved} />;
}
