// Server-side reads for the host's payout accounts
import { apiFetch, unwrapList } from "@/lib/api/client";
import type { ApiPayout, ApiPayoutStatus, Bank, BankChangeRequest, DataResponse, PayoutMethod } from "@/lib/api/types";

export async function getPayoutMethods(): Promise<PayoutMethod[]> {
  const res = await apiFetch<DataResponse<PayoutMethod[]>>("/payout/methods", { auth: true });
  return res.ok ? res.data.data ?? [] : [];
}

// Paystack's bank list for the dropdown, active banks only, A–Z
export async function getBanks(): Promise<Bank[]> {
  const res = await apiFetch<DataResponse<Bank[]>>("/payout/banks?country=nigeria", { auth: true });
  if (!res.ok) return [];
  const seen = new Set<string>();
  return (res.data.data ?? [])
    .filter((b) => b.active !== false && b.code && !seen.has(b.code) && seen.add(b.code))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Every payout to the host (or one status); the spec documents a bare array, so accept either shape
export async function getPayouts(status?: ApiPayoutStatus): Promise<ApiPayout[]> {
  const res = await apiFetch<unknown>(`/payout${status ? `?status=${status}` : ""}`, { auth: true });
  return res.ok ? unwrapList<ApiPayout>(res.data) : [];
}

// Bank change requests the host has made, so the card can show one that's still waiting for review
export async function getBankChangeRequests(): Promise<BankChangeRequest[]> {
  const res = await apiFetch<unknown>("/payout/new-methods", { auth: true });
  return res.ok ? unwrapList<BankChangeRequest>(res.data) : [];
}
