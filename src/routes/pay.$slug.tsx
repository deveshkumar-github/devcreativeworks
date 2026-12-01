import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPaymentBySlug } from "@/lib/payments.functions";
import { Lock } from "lucide-react";
import { ClientPortalView } from "@/components/portal/ClientPortalView";

export const Route = createFileRoute("/pay/$slug")({
  loader: async ({ params }) => {
    const payment = await getPaymentBySlug({ data: { slug: params.slug } });
    if (!payment) throw notFound();
    return { payment };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.payment
          ? `${loaderData.payment.title} — Client Portal · Dev Creative Works`
          : "Client Portal",
      },
      {
        name: "description",
        content: "Secure client portal & payment page from Dev Creative Works.",
      },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
    ],
  }),
  errorComponent: () => <PayFallback message="Something went wrong loading this client portal." />,
  notFoundComponent: () => (
    <PayFallback message="This client portal link is invalid or no longer active." />
  ),
  component: PayPage,
});

function PayFallback({ message }: { message: string }) {
  return (
    <div className="portal-shell min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-white to-teal-50/50 p-6 text-center">
      <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">Portal unavailable</h1>
        <p className="mt-1.5 text-sm text-slate-500">{message}</p>
        <Link
          to="/client-portal"
          className="mt-5 inline-flex h-9 items-center justify-center rounded-xl bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700 transition"
        >
          Go to Client Login
        </Link>
      </div>
    </div>
  );
}

function PayPage() {
  const { payment } = Route.useLoaderData();
  return <ClientPortalView payment={payment} />;
}
