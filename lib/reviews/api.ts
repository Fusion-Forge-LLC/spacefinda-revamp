// Server-side reads for the host reviews page. Like lib/host/api.ts, they return null/[] on failure
// so the page falls back to its empty state.
import { apiFetch, unwrapList } from "@/lib/api/client";
import type { DataResponse } from "@/lib/api/types";
import type { ApiReview, ApiReviewSummary, ReviewListPage, ReviewSort } from "./types";

const query = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") q.set(key, String(value));
  return q.size ? `?${q}` : "";
};

// Replaces /host/ratings/summary on the reviews page: this one also has the per-star counts and an apartmentId filter
export async function getReviewSummary(apartmentId?: string): Promise<ApiReviewSummary | null> {
  const res = await apiFetch<DataResponse<ApiReviewSummary>>(`/host/reviews/summary${query({ apartmentId })}`, { auth: true });
  return res.ok ? res.data.data ?? null : null;
}

export async function getReviews(
  params: { apartmentId?: string; rating?: number; sort?: ReviewSort; page?: number; limit?: number } = {}
): Promise<ApiReview[]> {
  const res = await apiFetch<ReviewListPage>(`/host/reviews${query({ ...params, limit: params.limit ?? 50 })}`, { auth: true });
  return res.ok ? unwrapList<ApiReview>(res.data) : [];
}
