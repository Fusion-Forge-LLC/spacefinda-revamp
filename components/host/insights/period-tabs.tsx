import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { InsightPeriod } from "@/lib/insights/types";

export const PERIOD_LABELS: Record<InsightPeriod, string> = {
  month: "This month",
  "3-months": "Last 3 months",
  "6-months": "Last 6 months",
  year: "This year",
};

// Segmented control where each option links to `?period=<value>`, so the choice survives refreshes.
// `keep` holds the page's other params (listing, year, city) so switching period doesn't reset them.
export default function PeriodTabs({ active, keep = {} }: { active: InsightPeriod; keep?: Record<string, string | undefined> }) {
  const href = (period: InsightPeriod) => {
    const query = new URLSearchParams(Object.entries(keep).filter((e): e is [string, string] => Boolean(e[1])));
    if (period !== "month") query.set("period", period);
    return query.size ? `/host/insight?${query}` : "/host/insight";
  };

  return (
    <nav aria-label="Period" className="flex max-w-full overflow-x-auto rounded-lg border border-gray-100 bg-white p-1">
      {(Object.keys(PERIOD_LABELS) as InsightPeriod[]).map((period) => {
        const isActive = period === active;
        return (
          <Link
            key={period}
            href={href(period)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-md px-3 py-1.5 text-xs md:text-sm whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30",
              isActive ? "bg-primary text-white" : "text-Text-dark hover:bg-primary-containers hover:text-primary"
            )}
          >
            {PERIOD_LABELS[period]}
          </Link>
        );
      })}
    </nav>
  );
}
