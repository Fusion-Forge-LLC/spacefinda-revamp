import React from "react";
import { cn } from "@/lib/utils";
import type { OccupancyCell, OccupancyHeatmapData } from "@/lib/insights/types";
import SectionCard from "../section-card";

// Indexed by the API's `bucket` (0 to 4); labels are replaced by the API's legend when it sends one
const BUCKETS = [
  { label: "0% booked", className: "border border-gray-200 bg-white" },
  { label: "1–24%", className: "bg-[#E1EAFD]" },
  { label: "25–49%", className: "bg-[#C3D6FB]" },
  { label: "50–74%", className: "bg-primary" },
  { label: "75–100%", className: "bg-navy" },
];

// Weeks before any listing was live: nothing could be booked, so don't colour them as 0%
const NOT_LIVE = "border border-dashed border-gray-200 bg-text-Grey-Muted/50";

function cellTitle(month: string, week: number, cell: OccupancyCell) {
  if (!cell.live) return `${month}, week ${week}: not live yet`;
  const blocked = cell.blockedNights ? `, ${cell.blockedNights} ${cell.blockedNights === 1 ? "night" : "nights"} blocked` : "";
  return `${month}, week ${week} (${cell.label}): ${cell.percent}% booked${blocked}`;
}

export default function OccupancyHeatmap({
  listing,
  data,
  listingSelect,
}: {
  listing: string;
  data: OccupancyHeatmapData | null;
  listingSelect?: React.ReactNode;
}) {
  const months = data?.months ?? [];
  const weeks = Math.max(0, ...months.map((m) => m.weeks.length));
  const note = data?.patterns[0];

  return (
    <SectionCard>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base md:text-lg font-medium text-Text-dark">Occupancy heatmap</h2>
          <p className="mt-1 text-xs md:text-sm text-Text-body-text">
            {listing}
            {data?.range && ` · ${data.range}`} · Each cell = one week
          </p>
        </div>
        {listingSelect}
      </div>

      {months.length === 0 ? (
        <p className="mt-6 rounded-lg bg-text-Grey-Muted px-3 py-6 text-center text-xs md:text-sm text-Text-body-text">
          No occupancy data to show for this listing yet.
        </p>
      ) : (
        <>
          <div className="mt-6 overflow-x-auto pb-1">
            <table className="w-full table-fixed border-separate border-spacing-1.5 text-xs text-Text-body-text" style={{ minWidth: months.length * 56 + 60 }}>
              <thead>
                <tr>
                  <th className="w-14" />
                  {months.map(({ month }) => (
                    <th key={month} scope="col" className="pb-1 font-normal">
                      {month}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: weeks }, (_, week) => (
                  <tr key={week}>
                    <th scope="row" className="pr-1 text-left font-normal whitespace-nowrap">
                      Week {week + 1}
                    </th>
                    {months.map(({ month, weeks: cells }) => {
                      const cell = cells[week];
                      return (
                        <td key={month} className="relative p-0">
                          {cell && (
                            <>
                              <div
                                title={cellTitle(month, week + 1, cell)}
                                className={cn("h-9 rounded-md md:h-12", cell.live ? BUCKETS[cell.bucket].className : NOT_LIVE)}
                              />
                              <span className="sr-only">{cell.live ? `${cell.percent}% booked` : "Not live"}</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-Text-body-text">
            {BUCKETS.map((b, i) => (
              <li key={b.label} className="flex items-center gap-1.5">
                <span className={cn("size-4 rounded", b.className)} />
                {data?.legend[i] ?? b.label}
              </li>
            ))}
          </ul>

          {note && (
            <p className="mt-4 rounded-lg bg-text-Grey-Muted px-3 py-2.5 text-xs leading-5 text-Text-body-text">
              <span className="font-medium text-Text-dark">Pattern spotted:</span> {note}
            </p>
          )}
        </>
      )}
    </SectionCard>
  );
}
