// Server-side reads for the host Insights page. Like lib/host/api.ts, each returns null on failure
// (not signed in, not a host yet, backend down) so the page falls back to its empty states.
import { apiFetch } from "@/lib/api/client";
import type { DataResponse } from "@/lib/api/types";
import type {
  ApiDemand,
  ApiEarningsTrend,
  ApiInsightPeriod,
  ApiInsightsOverview,
  ApiListingPerformance,
  ApiOccupancyHeatmap,
  ApiResponsePerformance,
  ApiReviewTrend,
} from "./types";

type Params = Record<string, string | number | undefined>;

async function getInsight<T>(path: string, params: Params = {}): Promise<T | null> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") query.set(key, String(value));
  const res = await apiFetch<DataResponse<T>>(`/host/insights/${path}${query.size ? `?${query}` : ""}`, { auth: true });
  return res.ok ? res.data?.data ?? null : null;
}

export const getInsightsOverview = (period: ApiInsightPeriod) => getInsight<ApiInsightsOverview>("overview", { period });

// Without a year the backend uses the current one
export const getEarningsTrend = (year?: number) => getInsight<ApiEarningsTrend>("earnings-trend", { year });

export const getListingPerformance = (period: ApiInsightPeriod) => getInsight<ApiListingPerformance>("listings", { period });

export const getResponsePerformance = (days?: number) => getInsight<ApiResponsePerformance>("response-performance", { days });

// Without apartmentId the grid adds up every live listing; without from/to it's the last 6 months
export const getOccupancyHeatmap = (params: { apartmentId?: string; from?: string; to?: string } = {}) =>
  getInsight<ApiOccupancyHeatmap>("occupancy-heatmap", params);

export const getReviewTrend = (params: { months?: number; apartmentId?: string } = {}) => getInsight<ApiReviewTrend>("review-trend", params);

// Without a city the backend uses the city most of the host's listings are in
export const getDemand = (city?: string) => getInsight<ApiDemand>("demand", { city });
