import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowLeft, FileText, Printer, ShieldCheck } from "lucide-react";
import logoAsset from "@/assets/dev-logo.png.asset.json";

export const Route = createFileRoute("/client-portal/terms")({
  head: () => ({
    meta: [
      { title: "Client Portal Terms & Conditions — Dev Creative Works" },
      {
        name: "description",
        content: "Terms and conditions governing use of the Dev Creative Works Client Portal.",
      },
    ],
  }),
  component: ClientPortalTermsPage,
});

const TERMS_SECTIONS: Array<{ number: string; title: string; body: string }> = [
  {
    number: "1",
    title: "Project Scope",
    body: "All development work will be completed according to the features, requirements and deliverables approved in the individual project agreement.",
  },
  {
    number: "2",
    title: "Additional Requests",
    body: "Any new pages, features, integrations or major changes outside the approved project scope may involve additional charges.",
  },
  {
    number: "3",
    title: "Payment Terms",
    body: "All payments must be completed according to the payment schedule agreed upon before project commencement.",
  },
  {
    number: "4",
    title: "Project Timeline & Delivery",
    body: "All delivery dates are tentative estimates and are not guaranteed or confirmed deadlines. Actual delivery may vary depending on project progress, technical requirements, client feedback, approvals and availability of required materials.",
  },
  {
    number: "5",
    title: "Client Responsibilities",
    body: "Clients must provide accurate business information, images, documents, content and other required materials within the requested timeframe.",
  },
  {
    number: "6",
    title: "Approvals & Locked Sections",
    body: "Once a page or section is reviewed, approved and locked, it will be considered finalized. Further modifications may be treated as additional work and may incur extra charges.",
  },
  {
    number: "7",
    title: "Progress Tracking",
    body: "The progress displayed in the Client Portal reflects the current development status. Progress indicators are updated according to completed tasks and project milestones.",
  },
  {
    number: "8",
    title: "Access & Security",
    body: "Client login credentials must remain confidential. Unauthorized sharing, access or interference with project resources is prohibited.",
  },
  {
    number: "9",
    title: "Source Code & Ownership",
    body: "Source code, administrative access and agreed project ownership will be handed over only after project completion, approval and receipt of full payment.",
  },
  {
    number: "10",
    title: "Project Communication & Third-Party Involvement",
    body: "All project-related discussions, feedback, instructions and approvals must be coordinated directly between the Service Provider and the client's authorized representative. No unauthorized third party, individual, agency or developer may participate in project discussions, interfere with development or access restricted project resources without prior approval from the Service Provider.",
  },
  {
    number: "11",
    title: "Third-Party Services",
    body: "Domain registration, hosting, APIs, payment gateways and external services are subject to their respective providers' terms, availability and charges.",
  },
  {
    number: "12",
    title: "Post-Launch Support",
    body: "Post-launch support and maintenance are not included unless specifically agreed upon in writing as part of the individual project agreement.",
  },
  {
    number: "13",
    title: "Cancellation",
    body: "Project cancellation, outstanding payments and any applicable refunds will be handled according to the individual project agreement and applicable law.",
  },
  {
    number: "14",
    title: "Service Provider Branding & Credit",
    body: 'A "Designed & Developed by ABC " credit will be displayed in the website footer and within the Admin Panel. This branding is part of our standard development practice and will remain unless otherwise mutually agreed in writing.',
  },
  {
    number: "15",
    title: "Modification of Terms & Conditions",
    body: "Dev Creative Works reserves the right to modify, update or revise these Terms & Conditions at any time. Updated terms will be published in the Client Portal. Changes will apply prospectively, subject to applicable law and existing signed project agreements.",
  },
  {
    number: "16",
    title: "Service Provider Status",
    body: "Services are currently provided independently under the name Dev Creative Works. It is not represented as a registered company or incorporated legal entity. Project agreements and transactions are entered into by the individual service provider.",
  },
  {
    number: "17",
    title: "Acceptance",
    body: "By accessing the Client Portal and accepting these terms, the client acknowledges that they have read, understood and agreed to the conditions stated above, subject to the individual project agreement.",
  },
];

function ClientPortalTermsPage() {
  return (
    <div className="portal-shell min-h-screen bg-[#F7FAFF] text-slate-900 py-8 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        {/* Top Action Bar */}
        <div className="portal-no-print flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/client-portal"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-blue-100 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:text-[#1565d8] hover:border-blue-200 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Client Portal Login
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" /> Print / Save PDF
          </button>
        </div>

        {/* Hero Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden rounded-3xl border border-blue-200/90 bg-gradient-to-br from-[#EAF2FF] via-white to-[#FFF1E6] shadow-sm"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-[#3b82f6] to-[#f97316]" />
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="h-16 w-16 rounded-2xl border border-blue-100 bg-white p-2.5 shadow-2xs flex items-center justify-center shrink-0">
              <img
                src={logoAsset.url}
                alt="Dev Creative Works"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-0.5 text-[11px] font-semibold text-[#1565d8]">
                <FileText className="h-3.5 w-3.5" /> CLIENT PORTAL – TERMS &amp; CONDITIONS
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Dev Creative Works
              </h1>
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                Website Design • Development • Digital Solutions
              </p>
            </div>
          </div>
        </motion.section>

        {/* Terms Document Body */}
        <div className="rounded-3xl border border-blue-100 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="rounded-2xl border border-blue-100 bg-[#F7FAFF] px-4 py-3.5 text-sm text-slate-700 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-[#1565d8] shrink-0 mt-0.5" />
            <span>
              By accessing and using this Client Portal, the client agrees to the following terms
              and conditions:
            </span>
          </div>

          <ol className="space-y-4">
            {TERMS_SECTIONS.map((sec) => (
              <li
                key={sec.number}
                className="rounded-2xl border border-slate-200/80 bg-[#F7FAFF]/50 p-4 sm:p-5 flex gap-3.5 items-start"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white border border-blue-100 text-xs font-bold text-[#1565d8] tabular-nums shadow-2xs">
                  {sec.number}
                </span>
                <div className="space-y-1 min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                    {sec.number}. {sec.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{sec.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="pt-5 border-t border-slate-200/80 text-center space-y-1">
            <div className="text-sm font-bold text-slate-900">
              Thank you for choosing Dev Creative Works.
            </div>
            <div className="text-xs italic text-slate-500">
              Turning Ideas into Digital Experiences.
            </div>
            <div className="portal-no-print pt-4">
              <Link
                to="/client-portal"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#2563eb] px-5 text-xs font-semibold text-white shadow-xs hover:brightness-105 transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Return to Client Portal Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
