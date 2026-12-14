// API -> UI mappers for the Insights page. The spec is new, so every field is read defensively.
import type { HostListingStatus } from "@/lib/dummy";
import type {
  ApiDemand,
  ApiEarningsTrend,
  ApiInsightComparison,
  ApiInsightListingStatus,
  ApiInsightsOverview,
  ApiListingPerformance,
  ApiOccupancyHeatmap,
  ApiResponsePerformance,
  ApiReviewTrend,
  DemandData,
  EarningsTrend,
  InsightChange,
  InsightListingRow,
  InsightOverview,
  OccupancyHeatmapData,
  ResponsePerformanceData,
  ReviewTrendMonth,
} from "./types";

const num = (n: unknown, fallback = 0) => (typeof n === "number" && Number.isFinite(n) ? n : fallback);
const numOrNull = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : null);
const list = <T>(value: T[] | undefined | null): T[] => (Array.isArray(value) ? value : []);

// The platform's commission when the response leaves it out
const DEFAULT_COMMISSION = 10;

// "2026-04" -> "Apr" (or "Apr 2026"); falls back to the raw string if it isn't a month
export function monthLabel(month: string | undefined, withYear = false) {
  const match = month?.match(/^(\d{4})-(\d{2})/);
  if (!match) return month ?? "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
  return date.toLocaleDateString("en-GB", { month: "short", year: withYear ? "numeric" : undefined, timeZone: "UTC" });
}

// "2026-07".."2026-12" -> "Jul – Dec 2026"; "2025-11".."2026-04" -> "Nov 2025 – Apr 2026"
export function monthRange(from: string | undefined, to: string | undefined) {
  if (!from || !to) return monthLabel(from ?? to, true);
  if (from === to) return monthLabel(from, true);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${monthLabel(from, !sameYear)} – ${monthLabel(to, true)}`;
}

// "2026-11-15" -> "15 Nov 2026"
export function dayLabel(date: string) {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function toChange(comparison: ApiInsightComparison | undefined, current: number, previous: number | undefined): InsightChange {
  // Work it out ourselves if the comparison is missing
  const diff = current - num(previous, current);
  const direction = comparison?.direction ?? (diff > 0 ? "increase" : diff < 0 ? "decrease" : "no_change");
  return {
    direction,
    percent: comparison ? numOrNull(comparison.changePercent) : previous ? Math.round((Math.abs(diff) / previous) * 100) : null,
    // Both changes are documented as always positive; the sign comes from `direction`
    amount: Math.abs(num(comparison?.changeAmount, diff)),
  };
}

export function toInsightOverview(data: ApiInsightsOverview): InsightOverview {
  const pick = (field: ApiInsightsOverview["revenue"]) => {
    const current = num(field?.current);
    return { current, change: toChange(field?.comparison, current, field?.previous) };
  };
  return {
    commissionPercent: num(data.commissionPercent, DEFAULT_COMMISSION),
    revenue: pick(data.revenue),
    bookings: pick(data.bookings),
    views: { ...pick(data.views), trackedSince: data.views?.trackedSince ?? null },
  };
}

export function toEarningsTrend(data: ApiEarningsTrend): EarningsTrend {
  return {
    year: num(data.year, new Date().getFullYear()),
    commissionPercent: num(data.commissionPercent, DEFAULT_COMMISSION),
    months: list(data.months).map((m) => ({ month: monthLabel(m.month), amount: m.isFuture ? null : num(m.earnings) })),
  };
}

const STATUS: Record<ApiInsightListingStatus, HostListingStatus> = {
  pending_review: "review",
  active: "live",
  paused: "paused",
  suspended: "suspended",
};

export function toListingRows(data: ApiListingPerformance): InsightListingRow[] {
  return list(data.listings)
    .filter((l) => l.apartmentId)
    .map((l) => ({
      id: l.apartmentId!,
      title: l.title || l.neighbourhood || "Untitled listing",
      status: (l.status && STATUS[l.status]) ?? "live",
      views: num(l.views),
      bookings: num(l.bookings),
      revenue: num(l.revenue),
    }));
}

export function toResponsePerformance(data: ApiResponsePerformance): ResponsePerformanceData {
  return {
    windowDays: num(data.windowDays, 90),
    rate: numOrNull(data.responseRate),
    averageMinutes: numOrNull(data.averageResponseMinutes),
    guestMessages: num(data.guestMessages),
    fastResponder: data.badge?.fastResponder === true,
    rateNeeded: num(data.badge?.rateNeeded, 90),
    minimumMessages: num(data.badge?.minimumMessages, 5),
  };
}

// 87 -> "Under 2 hrs avg", 25 -> "25 mins avg", 3000 -> "2 days avg"
export function averageResponseLabel(minutes: number | null) {
  if (minutes === null) return "No replies yet";
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} ${Math.round(minutes) === 1 ? "min" : "mins"} avg`;
  const hours = minutes / 60;
  if (hours < 24) return `Under ${Math.ceil(hours)} ${Math.ceil(hours) === 1 ? "hr" : "hrs"} avg`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} avg`;
}

export function toOccupancyHeatmap(data: ApiOccupancyHeatmap): OccupancyHeatmapData {
  return {
    range: monthRange(data.from, data.to),
    // Indexed by bucket so the colours line up even if the legend comes back out of order
    legend: list(data.legend).reduce<string[]>((labels, l) => {
      if (typeof l.bucket === "number" && l.label) labels[l.bucket] = l.label;
      return labels;
    }, []),
    months: list(data.months).map((m) => ({
      month: monthLabel(m.month) || m.name?.slice(0, 3) || "",
      // Always four weeks per the spec, but sort in case they arrive out of order
      weeks: list(m.weeks)
        .slice()
        .sort((a, b) => num(a.week) - num(b.week))
        .map((w) => {
          const percent = num(w.percent);
          return {
            label: w.from && w.to ? `${dayLabel(w.from)} – ${dayLabel(w.to)}` : `Week ${num(w.week)}`,
            percent,
            bucket: Math.min(4, Math.max(0, num(w.bucket, bucketForPercent(percent)))),
            bookedNights: num(w.bookedNights),
            blockedNights: num(w.blockedNights),
            live: w.live !== false,
          };
        }),
    })),
    patterns: list(data.patterns)
      .map((p) => p.message)
      .filter((m): m is string => Boolean(m)),
  };
}

// Same cut-offs as the documented legend (0, 1–24, 25–49, 50–74, 75–100)
const bucketForPercent = (percent: number) => (percent <= 0 ? 0 : percent < 25 ? 1 : percent < 50 ? 2 : percent < 75 ? 3 : 4);

export function toReviewTrend(data: ApiReviewTrend): ReviewTrendMonth[] {
  return list(data.months).map((m) => ({
    month: monthLabel(m.month),
    rating: numOrNull(m.averageRating),
    reviews: num(m.reviews),
  }));
}

export function toDemand(data: ApiDemand): DemandData {
  const enoughData = data.enoughData === true;
  return {
    city: data.city ?? null,
    enoughData,
    basedOnBookings: num(data.basedOnBookings),
    peakMonths: list(data.peakMonths),
    from: data.from ?? "",
    to: data.to ?? "",
    months: list(data.months).map((m) => ({
      month: m.name || (m.month ? new Date(Date.UTC(2000, m.month - 1, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" }) : ""),
      index: Math.min(100, Math.max(0, num(m.index))),
      level: enoughData ? m.level ?? null : null,
    })),
  };
}

// "August and December", "May, August and December"
export const joinWords = (words: string[]) =>
  words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
