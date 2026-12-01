// Converts the backend's payout records into the rows the payout tables render
import { format, parseISO } from "date-fns";
import type { ApiPayout } from "@/lib/api/types";
import type { HostPayout, HostPayoutStatus } from "@/lib/dummy";
import { bookingRef } from "@/lib/host/mappers";

const titleCase = (s: string) => s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());

// Still to be paid out; everything else belongs in the history
export const UPCOMING_PAYOUT: HostPayoutStatus[] = ["upcoming", "pending", "processing"];

export function toHostPayout(payout: ApiPayout): HostPayout {
  const booking = typeof payout.booking === "object" ? payout.booking : null;
  const apartment = booking?.apartment ?? payout.apartment;
  const guest = booking?.guest;
  const date = booking?.checkIn ?? payout.scheduledFor ?? payout.paidAt ?? payout.createdAt;
  const bookingId = typeof payout.booking === "string" ? payout.booking : booking?._id;

  return {
    id: payout._id,
    // Same "11 Apr 2026" format the history's month filter splits on
    checkInDate: date ? format(parseISO(date), "dd MMM yyyy") : "",
    property: (typeof apartment === "object" && apartment?.title) || "Your listing",
    renter: titleCase((typeof guest === "object" && (guest?.fullname ?? guest?.fullName)) || "Guest"),
    reference: booking?.reference ?? (bookingId ? bookingRef(bookingId) : payout.reference ?? ""),
    amount: payout.amount,
    status: payout.status,
  };
}
