// API shapes for GET /host/insights/*. Fields are optional where the spec leaves room for doubt,
// and the mappers in ./mappers.ts fill in defaults so the widgets never see undefined.
import type { HostListingStatus } from "@/lib/dummy";

// ---- UI ----

// The values used in ?period= (kept from the dummy-data version so existing links still work)
export const INSIGHT_PERIODS = ["month", "3-months", "6-months", "year"] as const;
export type InsightPeriod = (typeof INSIGHT_PERIODS)[number];

export type ApiInsightPeriod = "this_month" | "last_3_months" | "last_6_months" | "this_year";

export const PERIOD_TO_API: Record<InsightPeriod, ApiInsightPeriod> = {
  month: "this_month",
  "3-months": "last_3_months",
  "6-months": "last_6_months",
  year: "this_year",
};

export type DemandLevel = "none" | "low" | "medium" | "high" | "peak";

export interface InsightListingRow {
  id: string;
  title: string;
  status: HostListingStatus;
  views: number;
  bookings: number;
  revenue: number;
}

export interface InsightChange {
  direction: "increase" | "decrease" | "no_change";
  percent: number | null;
  amount: number;
}

export interface InsightOverview {
  commissionPercent: number;
  revenue: { current: number; change: InsightChange };
  bookings: { current: number; change: InsightChange };
  views: { current: number; change: InsightChange; trackedSince: string | null };
}

export interface EarningsTrend {
  year: number;
  commissionPercent: number;
  // null for months that haven't started yet
  months: { month: string; amount: number | null }[];
}

export interface ResponsePerformanceData {
  windowDays: number;
  rate: number | null;
  averageMinutes: number | null;
  guestMessages: number;
  fastResponder: boolean;
  rateNeeded: number;
  minimumMessages: number;
}

export interface OccupancyCell {
  label: string;
  percent: number;
  bucket: number;
  bookedNights: number;
  blockedNights: number;
  live: boolean;
}

export interface OccupancyHeatmapData {
  range: string;
  legend: string[];
  months: { month: string; weeks: OccupancyCell[] }[];
  patterns: string[];
}

export interface ReviewTrendMonth {
  month: string;
  rating: number | null;
  reviews: number;
}

export interface DemandData {
  city: string | null;
  enoughData: boolean;
  basedOnBookings: number;
  peakMonths: string[];
  from: string;
  to: string;
  months: { month: string; index: number; level: DemandLevel | null }[];
}

// ---- API ----

export interface ApiInsightComparison {
  direction?: "increase" | "decrease" | "no_change";
  changePercent?: number | null;
  changeAmount?: number;
}

interface ApiCurrentPrevious {
  current?: number;
  previous?: number;
  comparison?: ApiInsightComparison;
}

interface ApiDateRange {
  from?: string;
  to?: string;
}

export interface ApiInsightsOverview {
  period?: ApiInsightPeriod;
  currency?: string;
  commissionPercent?: number;
  current?: ApiDateRange;
  previous?: ApiDateRange;
  revenue?: ApiCurrentPrevious;
  bookings?: ApiCurrentPrevious;
  views?: ApiCurrentPrevious & { trackedSince?: string | null };
}

export interface ApiEarningsTrend {
  year?: number;
  currency?: string;
  commissionPercent?: number;
  total?: number;
  months?: { month?: string; earnings?: number; bookings?: number; isFuture?: boolean }[];
}

export type ApiInsightListingStatus = "pending_review" | "active" | "paused" | "suspended";

export interface ApiListingPerformance {
  period?: ApiInsightPeriod;
  current?: ApiDateRange;
  currency?: string;
  commissionPercent?: number;
  listings?: {
    apartmentId?: string;
    title?: string | null;
    neighbourhood?: string | null;
    status?: ApiInsightListingStatus;
    views?: number;
    bookings?: number;
    revenue?: number;
  }[];
  totals?: { views?: number; bookings?: number; revenue?: number };
  trackedSince?: string | null;
}

export interface ApiResponsePerformance {
  windowDays?: number;
  responseRate?: number | null;
  averageResponseMinutes?: number | null;
  guestMessages?: number;
  answeredInTime?: number;
  waiting?: number;
  badge?: { fastResponder?: boolean; rateNeeded?: number; minimumMessages?: number };
}

export interface ApiOccupancyHeatmap {
  scope?: "all" | "one";
  apartments?: { _id: string; title?: string | null }[];
  from?: string;
  to?: string;
  legend?: { bucket?: number; label?: string }[];
  months?: {
    month?: string;
    name?: string;
    weeks?: {
      week?: number;
      from?: string;
      to?: string;
      days?: number;
      listings?: number;
      availableNights?: number;
      bookedNights?: number;
      blockedNights?: number;
      percent?: number;
      bucket?: number;
      live?: boolean;
    }[];
  }[];
  patterns?: { apartmentId?: string; title?: string | null; month?: string; weeks?: number[]; message?: string }[];
}

export interface ApiReviewTrend {
  months?: { month?: string; averageRating?: number | null; reviews?: number }[];
}

export interface ApiDemand {
  city?: string | null;
  from?: string;
  to?: string;
  enoughData?: boolean;
  basedOnBookings?: number;
  peakMonths?: string[];
  months?: { month?: number; name?: string; bookings?: number; index?: number; level?: DemandLevel | null }[];
}
