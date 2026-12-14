// Shapes of the host reviews endpoints (/host/reviews*). Kept loose where the spec marks fields nullable.

export interface ApiReviewSummary {
  averageRating: number;
  totalReviews: number;
  // How many of the host's listings the reviews came from
  totalListings: number;
  // Keyed "1".."5"; a missing key is treated as 0
  starCounts?: Partial<Record<"1" | "2" | "3" | "4" | "5", number>>;
}

export interface ApiReviewReply {
  text: string;
  repliedAt?: string;
  editedAt?: string | null;
}

export interface ApiReview {
  _id: string;
  rating: number;
  // null when the guest only left stars
  comment?: string | null;
  createdAt?: string;
  // null when the guest's account no longer exists
  reviewer?: { _id?: string; firstName?: string; lastName?: string; avatarUrl?: string | null } | null;
  apartment?: { _id?: string; title?: string | null } | null;
  hostReply?: ApiReviewReply | null;
}

export interface ReviewListPage {
  data: ApiReview[];
  pagination?: { page: number; limit: number; total: number; pages: number };
}

export type ReviewSort = "newest" | "oldest" | "highest" | "lowest";

// What the review card renders
export interface HostReview {
  id: string;
  listingId?: string;
  listingTitle?: string;
  renter: { name: string; avatar?: string };
  date: string;
  rating: number;
  comment?: string;
  reply?: string;
}

// One chip in the listing filter on the reviews page
export interface ReviewedListing {
  id: string;
  label: string;
}
