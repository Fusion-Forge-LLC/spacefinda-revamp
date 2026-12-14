import React from "react";
import Rating from "@/components/property-detail/rating";
import { cn } from "@/lib/utils";
import type { ReviewTrendMonth } from "@/lib/insights/types";
import SectionCard from "../section-card";

// The latest month is highlighted; months without reviews show a dash
export default function ReviewTrend({ months }: { months: ReviewTrendMonth[] }) {
  return (
    <SectionCard>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base md:text-lg font-medium text-Text-dark">Review score trend</h2>
        <span className="text-xs md:text-sm text-Text-body-text">Average rating per month</span>
      </div>

      <ul className="mt-5 flex gap-2 overflow-x-auto">
        {months.length === 0 && <li className="w-full py-4 text-center text-xs md:text-sm text-Text-body-text">No reviews yet.</li>}
        {months.map(({ month, rating, reviews }, i) => {
          const isLatest = i === months.length - 1;
          return (
            <li
              key={`${month}-${i}`}
              className={cn("flex min-w-28 flex-1 flex-col items-center gap-2 rounded-xl px-3 py-4", isLatest && "bg-primary-containers")}
            >
              <p
                className={cn("text-lg font-medium", isLatest ? "text-primary" : "text-Text-dark")}
                title={`${reviews} ${reviews === 1 ? "review" : "reviews"}`}
              >
                {rating === null ? "—" : rating.toFixed(1)}
              </p>
              <Rating rating={rating ?? 0} size={16} showNumber={false} showReviews={false} />
              <p className={cn("text-xs", isLatest ? "text-primary" : "text-Text-body-text")}>{month}</p>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
