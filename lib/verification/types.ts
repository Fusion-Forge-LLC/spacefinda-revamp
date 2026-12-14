// Shapes of /host/identity-verification

export type ApiVerificationStatus = "not_submitted" | "pending" | "approved" | "rejected";

// The backend's exact enum strings (note the lowercase "license" / "passport")
export type ApiIdType = "NIN Slip" | "National ID Card" | "Driver's license" | "International passport";

export interface ApiIdentityVerification {
  status: ApiVerificationStatus;
  idType?: ApiIdType | null;
  idImageUrl?: string | null;
  selfieUrl?: string | null;
  // Only when rejected
  rejectionReason?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
}

export interface IdentityVerificationInput {
  idType: ApiIdType;
  idImageUrl: string;
  selfieUrl: string;
}
