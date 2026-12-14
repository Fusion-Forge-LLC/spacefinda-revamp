"use server";

import { apiFetch } from "@/lib/api/client";
import type { ApiResult, DataResponse } from "@/lib/api/types";
import { toHostReview } from "./mappers";
import type { ApiReview, HostReview } from "./types";

const replyPath = (id: string) => `/host/reviews/${encodeURIComponent(id)}/reply`;

const toResult = (res: ApiResult<DataResponse<ApiReview>>): ApiResult<HostReview | null> =>
  res.ok ? { ok: true, data: res.data.data ? toHostReview(res.data.data) : null } : res;

// Also edits an existing reply: the backend keeps one reply per review and replaces it
export async function replyToReview(id: string, text: string): Promise<ApiResult<HostReview | null>> {
  return toResult(await apiFetch<DataResponse<ApiReview>>(replyPath(id), { method: "PUT", body: { text }, auth: true }));
}

// Removing a reply that isn't there is not an error
export async function deleteReviewReply(id: string): Promise<ApiResult<HostReview | null>> {
  return toResult(await apiFetch<DataResponse<ApiReview>>(replyPath(id), { method: "DELETE", auth: true }));
}
