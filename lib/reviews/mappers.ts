import { format, isValid, parseISO } from "date-fns";
import type { ApiListing } from "@/lib/api/types";
import { listingTitle } from "@/lib/host/mappers";
import type { ApiReview, ApiReviewSummary, HostReview, ReviewedListing } from "./types";

const reviewDate = (iso?: string) => {
  const date = iso ? parseISO(iso) : null;
  return date && isValid(date) ? format(date, "d MMM yyyy") : "";
};

export function toHostReview(review: ApiReview): HostReview {
  const name = [review.reviewer?.firstName, review.reviewer?.lastName].filter(Boolean).join(" ").trim();
  return {
    id: review._id,
    listingId: review.apartment?._id,
    listingTitle: review.apartment?.title ?? undefined,
    renter: { name: name || "Former guest", avatar: review.reviewer?.avatarUrl ?? undefined },
    date: reviewDate(review.createdAt),
    rating: Number(review.rating) || 0,
    comment: review.comment?.trim() || undefined,
    reply: review.hostReply?.text?.trim() || undefined,
  };
}

// Star counts from 5 down to 1, the order RatingSummary expects
export const starDistribution = (summary: ApiReviewSummary | null) =>
  (["5", "4", "3", "2", "1"] as const).map((star) => Number(summary?.starCounts?.[star]) || 0);

// The listing filter chips: listings known to have reviews, plus any listing seen in the reviews themselves.
// GET /host/listings only carries review stats for active listings, so a listing whose count is unknown
// (and isn't a draft, which can't be reviewed) is kept rather than hidden.
export function reviewedListings(listings: ApiListing[], reviews: HostReview[]): ReviewedListing[] {
  const chips = new Map<string, ReviewedListing>();
  for (const listing of listings) {
    const count = listing.stats?.totalReviews ?? listing.ratingCount;
    if (listing.status === "draft" || count === 0) continue;
    chips.set(listing._id, { id: listing._id, label: listingTitle(listing) });
  }
  for (const review of reviews) {
    if (review.listingId && !chips.has(review.listingId)) {
      chips.set(review.listingId, { id: review.listingId, label: review.listingTitle || "Untitled listing" });
    }
  }
  return [...chips.values()];
}
