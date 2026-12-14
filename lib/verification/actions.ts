"use server";

import { apiFetch } from "@/lib/api/client";
import type { ApiResult, DataResponse } from "@/lib/api/types";
import type { ApiIdentityVerification, IdentityVerificationInput } from "./types";

// Takes the Cloudinary urls of the already-uploaded ID photo and selfie (files go through /api/media first,
// since server action bodies are capped at 1MB). Re-sending while pending or after a rejection starts a new review.
export async function submitIdentityVerification(input: IdentityVerificationInput): Promise<ApiResult<ApiIdentityVerification | null>> {
  const res = await apiFetch<DataResponse<ApiIdentityVerification>>("/host/identity-verification", { method: "POST", body: input, auth: true });
  if (res.ok) return { ok: true, data: res.data.data ?? null };
  if (res.status === 409) return { ...res, message: "Your identity is already verified." };
  return res;
}
