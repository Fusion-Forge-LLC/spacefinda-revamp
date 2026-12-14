import React from "react";
import { formatNaira } from "@/lib/utils";
import type { EarningsTrend } from "@/lib/insights/types";
import SectionCard from "../section-card";

const MIN_STEP = 100000;
const MAX_TICKS = 5;

// 400000 -> "400k", 1500000 -> "1.5m"
const shortNaira = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}m` : `${n / 1000}k`);

// Smallest 1/2/5 x 10^n step (at least 100k) that fits the highest month in MAX_TICKS gridlines
function stepFor(highest: number) {
  let step = MIN_STEP;
  for (let i = 0; highest / step > MAX_TICKS - 1; i++) step = [1, 2, 5][(i + 1) % 3] * MIN_STEP * 10 ** Math.floor((i + 1) / 3);
  return step;
}

// `yearSelect` sits where the period label used to be, so the host can look at earlier years
export default function EarningsChart({ trend, yearSelect }: { trend: EarningsTrend; yearSelect?: React.ReactNode }) {
  const earnings = trend.months;
  const highest = Math.max(0, ...earnings.map((e) => e.amount ?? 0));
  const step = stepFor(highest);
  const top = Math.max(step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => top - i * step);

  return (
    <SectionCard
      title="Earnings trend"
      action={yearSelect ?? <span className="rounded-md border border-gray-100 px-2.5 py-1 text-xs text-Text-dark">{trend.year}</span>}
    >
      {earnings.length === 0 ? (
        <p className="mt-5 flex h-52 items-center justify-center rounded-lg bg-text-Grey-Muted text-xs md:text-sm text-Text-body-text">
          Earnings for {trend.year} aren&apos;t available right now.
        </p>
      ) : (
        <div className="flex gap-3 pt-5">
          {/* The bottom 24px of the plot holds the month labels */}
          <div className="h-52 pb-6 text-[10px] md:text-xs text-Text-body-text">
            <div className="relative h-full">
              {ticks.map((tick, i) => (
                <span key={tick} className="absolute -translate-y-1/2 leading-none" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}>
                  {shortNaira(tick)}
                </span>
              ))}
              {/* Sizes the column to the widest label */}
              <span className="invisible leading-none">{shortNaira(top)}</span>
            </div>
          </div>

          <ul className="flex h-52 flex-1 justify-around gap-1.5 md:gap-3">
            {earnings.map(({ month, amount }) => (
              <li key={month} className="flex max-w-16 flex-1 flex-col items-center gap-2">
                <div
                  className="relative w-full flex-1 overflow-hidden rounded-md bg-text-Grey-Muted"
                  title={amount === null ? `${month}: not started yet` : `${month}: ${formatNaira(amount)}`}
                >
                  {!!amount && <span className="absolute inset-x-0 bottom-0 rounded-md bg-primary" style={{ height: `${(amount / top) * 100}%` }} />}
                </div>
                <span className="h-4 text-[10px] md:text-xs text-Text-body-text">{month}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 border-t border-gray-100 pt-4 text-xs md:text-sm text-Text-body-text">
        Any amount you see here is based on your {100 - trend.commissionPercent}% payout after SpaceFinda&apos;s {trend.commissionPercent}%
      </p>
    </SectionCard>
  );
}
