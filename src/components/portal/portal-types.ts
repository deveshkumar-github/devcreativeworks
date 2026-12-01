export type Installment = {
  id?: string;
  label: string;
  amount: number;
  paid?: boolean;
  paid_at?: string | null;
  due_date?: string | null;
};

export type DashPage = {
  id: string;
  label: string;
  checked?: boolean;
  locked?: boolean;
  children?: DashPage[];
};

export type DashNote = {
  title?: string;
  body: string;
  tone?: "info" | "warning";
};

export type SessionSummary = {
  discussed?: string;
  decisions?: string;
  changes?: string;
  approved?: string;
  dev_actions?: string;
  client_actions?: string;
  next_session?: string;
  related?: string;
};

export type MeetSession = {
  id: string;
  title: string;
  scheduled_at: string;
  duration_minutes?: number;
  agenda?: string | null;
  related_section?: string | null;
  meet_link?: string | null;
  status?: string;
  participants?: string[];
  summary?: SessionSummary | null;
  client_acknowledged?: boolean;
};

export type PortalTab = "all" | "overview" | "dashboard" | "roadmap" | "sessions" | "notes" | "referrals";

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function countPages(pages: DashPage[]): { done: number; total: number; locked: number } {
  let done = 0;
  let total = 0;
  let locked = 0;
  const walk = (list: DashPage[]) => {
    for (const p of list) {
      total++;
      if (p.checked) done++;
      if (p.locked) locked++;
      if (p.children?.length) walk(p.children);
    }
  };
  walk(pages);
  return { done, total, locked };
}
