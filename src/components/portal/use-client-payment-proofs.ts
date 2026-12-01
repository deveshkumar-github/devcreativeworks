import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getClientPaymentProofs } from "@/lib/payments.functions";
import type { PaymentProof } from "@/lib/portal-meta";
import type { Installment } from "./portal-types";

const LOCAL_CACHE_PREFIX = "dcw_payment_proofs_";

export function readLocalProofs(portalUid: string): PaymentProof[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_CACHE_PREFIX}${portalUid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PaymentProof[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalProofs(portalUid: string, proofs: PaymentProof[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${LOCAL_CACHE_PREFIX}${portalUid}`, JSON.stringify(proofs));
  } catch {
    /* ignore quota errors */
  }
}

function filterValidLocalProofs(
  localProofs: PaymentProof[],
  resetAt?: string | null,
): PaymentProof[] {
  if (!resetAt) return localProofs;
  const resetMs = new Date(resetAt).getTime();
  if (!Number.isFinite(resetMs)) return localProofs;
  return localProofs.filter((p) => {
    const subMs = new Date(p.submitted_at).getTime();
    return Number.isFinite(subMs) && subMs > resetMs;
  });
}

export function mergeProofs(
  serverProofs: PaymentProof[],
  localProofs: PaymentProof[],
): PaymentProof[] {
  const byId = new Map<string, PaymentProof>();
  for (const p of localProofs) {
    if (p && p.id) byId.set(p.id, p);
  }
  for (const p of serverProofs) {
    if (p && p.id) byId.set(p.id, p);
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime(),
  );
}

/** Finds the most recent payment proof matching a specific installment milestone. */
export function findLatestProofForInstallment(
  proofs: PaymentProof[],
  inst: Installment,
): PaymentProof | undefined {
  const instLabel = inst.label.trim().toLowerCase();
  return proofs.find((p) => {
    if (p.installment_id && inst.id) {
      return p.installment_id === inst.id;
    }
    return p.installment_label.trim().toLowerCase() === instLabel;
  });
}

/** Shared live payment-proofs query synced with local cache so all cards react immediately to uploads, admin review, and resets. */
export function useClientPaymentProofs(
  portalUid: string,
  initialProofs: PaymentProof[],
  initialResetAt?: string | null,
) {
  const fetchProofs = useServerFn(getClientPaymentProofs);
  const initialLocal = filterValidLocalProofs(readLocalProofs(portalUid), initialResetAt);
  const initialMerged = mergeProofs(initialProofs, initialLocal);

  const query = useQuery({
    queryKey: ["client-payment-proofs", portalUid],
    queryFn: async () => {
      const res = await fetchProofs({ data: { portalUid } });
      const validLocal = filterValidLocalProofs(readLocalProofs(portalUid), res.resetAt);
      const merged = mergeProofs(res.proofs, validLocal);
      writeLocalProofs(portalUid, merged);
      return merged;
    },
    initialData: initialMerged,
    refetchInterval: 15000,
  });

  return {
    proofs: query.data ?? initialMerged,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
