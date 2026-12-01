"use client";

import React from "react";
import type { CalendarAvailability } from "@/lib/host/mappers";
import AvailabilityGrid, { AvailabilityActions, EMPTY_AVAILABILITY } from "./availability-grid";
import { useBlockedDates } from "./use-blocked-dates";

export default function AvailabilityCalendar({
  listingId,
  initialAvailability = EMPTY_AVAILABILITY,
}: {
  listingId?: string;
  initialAvailability?: CalendarAvailability;
}) {
  const isLive = Boolean(listingId);
  const { availability, toggle } = useBlockedDates(listingId, initialAvailability);

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
      <div className="mb-6">
        <AvailabilityActions />
      </div>

      <AvailabilityGrid availability={availability} onToggle={toggle} showBookings={isLive} disabled={!isLive} />

      {isLive && (
        <p className="mt-6 text-xs md:text-sm text-Text-body-text">
          Tap any date to block it. Tap again to unblock. You can always adjust from your owner dashboard.
        </p>
      )}
    </div>
  );
}
