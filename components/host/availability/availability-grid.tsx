"use client";

import React from "react";
import Link from "next/link";
import { format, isSameDay, parseISO, startOfToday } from "date-fns";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CalendarAvailability } from "@/lib/host/mappers";

const calendarClassNames = {
  root: "w-full",
  months: "relative flex flex-col",
  month: "flex w-full flex-col gap-4",
  nav: "absolute inset-x-0 top-0 flex items-center justify-between",
  button_previous: "btn-rounded size-7! md:size-7!",
  button_next: "btn-rounded size-7! md:size-7!",
  month_caption: "flex h-7 items-center justify-center",
  caption_label: "text-sm md:text-base font-medium text-Text-dark",
  weekdays: "mt-4 flex",
  weekday: "flex-1 pb-2 text-xs md:text-sm font-normal text-Text-body-text",
  week: "mt-1.5 flex w-full gap-1.5",
  day: "flex-1 p-0",
  today: "[&_button]:border [&_button]:border-primary [&_button]:text-primary",
  disabled: "",
};

const LEGEND = [
  { label: "Booked by renters", className: "bg-primary" },
  { label: "Blocked by you", className: "bg-text-Grey-Muted border border-gray-200" },
  { label: "Available", className: "bg-white border border-gray-200" },
  { label: "Today", className: "border border-primary" },
];

export const EMPTY_AVAILABILITY: CalendarAvailability = { booked: [], blocked: [] };

export function AvailabilityActions({ pill, rulesHref = "#rules" }: { pill?: boolean; rulesHref?: string }) {
  const shape = pill ? "rounded-full" : "rounded-md";
  const outline = cn("h-9 md:h-10 px-3 md:px-4", shape, pill ? "border-gray-200 text-Text-dark" : "border-primary text-primary");
  return (
    <div className="flex flex-wrap gap-2 md:gap-3">
      <Button className={cn("h-9 md:h-10 px-3 md:px-4", shape)}>Block dates</Button>
      <Button asChild variant="outline" className={outline}>
        <Link href={rulesHref}>Set availability</Link>
      </Button>
      <Button asChild variant="outline" className={outline}>
        <Link href="/host/bookings">View bookings</Link>
      </Button>
    </div>
  );
}

// Month calendar where tapping a free date toggles it as blocked; booked dates show the renter and can't be changed
export default function AvailabilityGrid({
  availability,
  onToggle,
  showBookings = true,
  compact,
  disabled,
}: {
  availability: CalendarAvailability;
  onToggle: (date: Date) => void;
  showBookings?: boolean;
  compact?: boolean;
  disabled?: boolean;
}) {
  const today = startOfToday();
  const booked = showBookings ? availability.booked.map((b) => ({ date: parseISO(b.date), renter: b.renter })) : [];
  const blocked = availability.blocked.map((d) => parseISO(d));

  return (
    <>
      <Calendar
        mode="multiple"
        selected={blocked}
        // The API toggles one night per call, so only the tapped date matters
        onSelect={(_, date) => onToggle(date)}
        startMonth={today}
        disabled={disabled ? true : [{ before: today }, ...booked.map((b) => b.date)]}
        modifiers={{ booked: booked.map((b) => b.date) }}
        modifiersClassNames={{ booked: "[&_button]:bg-primary! [&_button]:text-white! [&_button]:opacity-100!" }}
        showOutsideDays={false}
        formatters={{ formatWeekdayName: (date) => format(date, "EEE") }}
        classNames={calendarClassNames}
        components={{
          DayButton: ({ className, ...props }) => {
            const renter = booked.find((b) => isSameDay(b.date, props.day.date))?.renter;
            return (
              <CalendarDayButton
                {...props}
                className={cn(
                  className,
                  "aspect-auto rounded-lg text-sm md:text-base text-Text-dark hover:bg-primary-containers disabled:opacity-40",
                  compact ? "h-10 md:h-12" : "h-12 md:h-16",
                  "data-[selected-single=true]:bg-text-Grey-Muted data-[selected-single=true]:text-Text-body-text data-[selected-single=true]:line-through"
                )}
              >
                {props.children}
                {renter && <span className="text-[10px]! opacity-90! max-md:hidden">{renter}</span>}
              </CalendarDayButton>
            );
          },
        }}
        className="w-full p-0"
      />

      <div className={cn("flex flex-wrap gap-x-6 gap-y-2", compact ? "mt-4" : "mt-6")}>
        {LEGEND.map(({ label, className }) => (
          <span key={label} className="flex items-center gap-2 text-xs md:text-sm text-Text-body-text">
            <span className={cn("size-3.5 rounded-sm", className)} />
            {label}
          </span>
        ))}
      </div>
    </>
  );
}
