"use client";

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { toggleBlockedDate } from "@/lib/host/actions";
import type { CalendarAvailability } from "@/lib/host/mappers";

// Optimistic block/unblock: flip the tapped day straight away, then replace it with the server's list (or roll back)
export function useBlockedDates(listingId: string | undefined, initial: CalendarAvailability) {
  const [availability, setAvailability] = useState(initial);
  const [pending, startTransition] = useTransition();

  const toggle = (date: Date) => {
    if (!listingId) return;
    const day = format(date, "yyyy-MM-dd");
    const before = availability;
    const wasBlocked = before.blocked.includes(day);
    setAvailability({ ...before, blocked: wasBlocked ? before.blocked.filter((d) => d !== day) : [...before.blocked, day] });

    startTransition(async () => {
      const res = await toggleBlockedDate(listingId, day);
      if (!res.ok) {
        setAvailability(before);
        toast.error(res.message);
        return;
      }
      setAvailability((current) => ({ ...current, blocked: res.data.blocked }));
      toast(`${format(date, "EEE d MMM")} ${res.data.action === "blocked" ? "blocked" : "unblocked"}`);
    });
  };

  return { availability, setAvailability, toggle, pending };
}
