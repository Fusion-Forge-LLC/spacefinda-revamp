"use client";

import React, { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/modal/dialog";
import { loadAvailability } from "@/lib/host/actions";
import AvailabilityGrid, { AvailabilityActions, EMPTY_AVAILABILITY } from "../availability/availability-grid";
import { useBlockedDates } from "../availability/use-blocked-dates";

export default function ManageAvailabilityModal({
  open,
  onOpenChange,
  listingId,
  listingTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listingId: string;
  listingTitle: string;
}) {
  // Each tap saves straight away, so there's nothing to confirm or discard on close
  const { availability, setAvailability, toggle } = useBlockedDates(listingId, EMPTY_AVAILABILITY);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadAvailability(listingId).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setAvailability(res.data);
        setStatus("ready");
      } else {
        setError(res.message);
        setStatus("error");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [listingId, setAvailability]);

  const blockedCount = availability.blocked.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl max-h-[90dvh] gap-0 overflow-y-auto p-0">
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-4 py-4 md:px-5">
          <div>
            <DialogTitle className="text-base md:text-lg font-medium text-Text-dark">Manage Availability for {listingTitle}</DialogTitle>
            <DialogDescription className="mt-1 text-xs md:text-sm text-Text-body-text">
              Block dates, set availability, or view upcoming bookings
            </DialogDescription>
          </div>
          <DialogClose className="flex size-7 shrink-0 items-center justify-center rounded-full bg-text-Grey-Muted text-Text-body-text">
            <X className="size-3.5" />
            <span className="sr-only">Close</span>
          </DialogClose>
        </div>

        <div className="relative px-4 py-5 md:px-5">
          <div className="mb-6">
            <AvailabilityActions pill rulesHref="/host/availability#rules" />
          </div>
          {status === "error" ? (
            <p className="py-10 text-center text-sm text-Text-body-text">{error}</p>
          ) : (
            <AvailabilityGrid availability={availability} onToggle={toggle} disabled={status !== "ready"} compact />
          )}
          {status === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/60">
              <Loader2 className="size-6 animate-spin text-primary" />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-4 md:px-5">
          <p className="text-xs md:text-sm text-Text-body-text">
            Tap any date to block it. Tap again to unblock. Changes save straight away.
          </p>
          <p className="shrink-0 text-xs md:text-sm font-medium text-Text-dark">
            {blockedCount} {blockedCount === 1 ? "date" : "dates"} blocked
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
