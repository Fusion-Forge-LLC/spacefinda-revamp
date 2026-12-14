// Server-side read for the host's identity verification; null on failure (not signed in, not a host yet, etc.)
import { apiFetch } from "@/lib/api/client";
import type { DataResponse } from "@/lib/api/types";
import type { ApiIdentityVerification } from "./types";

export async function getIdentityVerification(): Promise<ApiIdentityVerification | null> {
  const res = await apiFetch<DataResponse<ApiIdentityVerification>>("/host/identity-verification", { auth: true });
  return res.ok ? res.data.data ?? null : null;
}
