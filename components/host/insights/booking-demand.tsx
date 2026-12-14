import React from "react";
import { cn } from "@/lib/utils";
import { joinWords, monthRange } from "@/lib/insights/mappers";
import type { DemandData, DemandLevel } from "@/lib/insights/types";
import SectionCard from "../section-card";

const BARS = 24;

const LEVEL_LABELS: Record<DemandLevel, string> = {
  none: "No bookings",
  low: "Low demand",
  medium: "Medium demand",
  high: "High demand",
  peak: "Peak demand",
};

// `citySelect` lets hosts with listings in several cities switch between them
export default function BookingDemand({ demand, citySelect }: { demand: DemandData | null; citySelect?: React.ReactNode }) {
  const city = demand?.city;
  const hasData = Boolean(demand?.enoughData && demand.months.length);

  return (
    <SectionCard>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base md:text-lg font-medium text-Text-dark">Booking demand{city ? ` in ${city}` : ""}</h2>
          <p className="mt-1 text-xs md:text-sm text-Text-body-text">When renters in your city are most likely to book</p>
        </div>
        {citySelect}
      </div>

      {!demand || !hasData ? (
        <p className="mt-5 rounded-lg bg-text-Grey-Muted px-3 py-6 text-center text-xs md:text-sm text-Text-body-text">
          {!demand
            ? "Booking demand isn't available right now."
            : !city
              ? "Add a listing to see when renters in your city book."
              : `There aren't enough bookings in ${city} yet to compare months. Check back as more renters book.`}
        </p>
      ) : (
        <>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {demand.months.map(({ month, index, level }) => {
              // The bar is filled by `index` (0 to 100, relative to the busiest month)
              const filled = Math.round((index / 100) * BARS);
              return (
                <li key={month} className="rounded-xl border border-gray-100 p-3">
                  <p className="text-sm font-medium text-Text-dark">{month}</p>
                  <div className="mt-2 flex h-5 gap-0.5" aria-hidden>
                    {Array.from({ length: BARS }, (_, i) => (
                      <span key={i} className={cn("flex-1 rounded-sm", i < filled ? "bg-primary" : "bg-text-Grey-Muted")} />
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-Text-body-text">{level ? LEVEL_LABELS[level] : "—"}</p>
                </li>
              );
            })}
          </ul>

          <p className="mt-4 rounded-lg bg-text-Grey-Muted px-3 py-2.5 text-xs leading-5 text-Text-body-text">
            {demand.peakMonths.length > 0 && `Renters in ${city} book most in ${joinWords(demand.peakMonths)}. `}
            Based on {demand.basedOnBookings} {demand.basedOnBookings === 1 ? "booking" : "bookings"} across SpaceFinda
            {demand.from && demand.to ? ` from ${monthRange(demand.from, demand.to)}` : ""}, by check-in month.
          </p>
        </>
      )}
    </SectionCard>
  );
}
