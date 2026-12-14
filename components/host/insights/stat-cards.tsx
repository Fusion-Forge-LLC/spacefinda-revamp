import React from "react";
import { Banknote, CalendarCheck, Eye, Minus, SquareCheckBig, TrendingDown, TrendingUp } from "lucide-react";
import { cn, formatCount, formatNaira } from "@/lib/utils";
import { dayLabel } from "@/lib/insights/mappers";
import type { InsightChange, InsightOverview } from "@/lib/insights/types";

// "+24% vs last period", or the plain difference when last period was 0
function changeNote(change: InsightChange, format: (n: number) => string) {
  if (change.direction === "no_change") return "Same as last period";
  const sign = change.direction === "increase" ? "+" : "−";
  return change.percent === null ? `${sign} ${format(change.amount)} vs last period` : `${sign}${change.percent}% vs last period`;
}

const count = (n: number) => formatCount(n, false);

export default function InsightStatCards({ overview, revenueLabel }: { overview: InsightOverview; revenueLabel: string }) {
  const { views, bookings, revenue } = overview;
  // Share of views that became paid bookings; meaningless until views are tracked
  const conversion = views.current ? (bookings.current / views.current) * 100 : null;

  // Saves aren't tracked by the API yet, so the saves card shows paid bookings instead
  const cards = [
    {
      label: "Total listing views",
      value: count(views.current),
      trend: views.trackedSince ? changeNote(views.change, count) : "Views aren't tracked yet",
      direction: views.trackedSince ? views.change.direction : undefined,
      icon: Eye,
      tone: "bg-primary-containers text-primary",
      hint: views.trackedSince ? `Counted since ${dayLabel(views.trackedSince)}` : undefined,
    },
    { label: "Bookings", value: count(bookings.current), trend: changeNote(bookings.change, count), direction: bookings.change.direction, icon: CalendarCheck, tone: "bg-amber-50 text-amber-700" },
    {
      label: "Booking conversion",
      value: conversion === null ? "—" : `${conversion.toFixed(1)}%`,
      trend: "Views that became bookings",
      icon: SquareCheckBig,
      tone: "bg-text-Grey-Muted text-Text-dark",
    },
    { label: revenueLabel, value: formatNaira(revenue.current), trend: changeNote(revenue.change, formatNaira), direction: revenue.change.direction, icon: Banknote, tone: "bg-green-50 text-green-600" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
      {cards.map(({ label, value, trend, direction, icon: Icon, tone, hint }) => {
        const TrendIcon = direction === "decrease" ? TrendingDown : direction === "no_change" ? Minus : TrendingUp;
        return (
          <div key={label} className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5" title={hint}>
            <div className={cn("flex size-8 items-center justify-center rounded-lg", tone)}>
              <Icon className="size-4" strokeWidth={1.5} />
            </div>
            <p className="mt-4 text-xs md:text-sm text-Text-body-text">{label}</p>
            <p className="mt-1 text-lg md:text-xl font-medium text-Text-dark">{value}</p>
            <p
              className={cn(
                "mt-2 flex items-center gap-1 text-xs",
                direction === "decrease" ? "text-red-600" : direction === "no_change" || !direction ? "text-Text-body-text" : "text-green-600"
              )}
            >
              {direction && <TrendIcon className="size-3 shrink-0" />}
              {trend}
            </p>
          </div>
        );
      })}
    </div>
  );
}
