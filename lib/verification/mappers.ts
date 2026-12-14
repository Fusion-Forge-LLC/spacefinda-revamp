import type { IdType } from "@/components/dashboard/verification/types";
import type { ApiIdentityVerification, ApiIdType, ApiVerificationStatus } from "./types";

// The verification flow's ID choices -> the API's idType enum
export const API_ID_TYPE: Record<IdType, ApiIdType> = {
  nin: "NIN Slip",
  "national-id": "National ID Card",
  "drivers-licence": "Driver's license",
  passport: "International passport",
};

const STATUSES: ApiVerificationStatus[] = ["not_submitted", "pending", "approved", "rejected"];

// Unknown or missing statuses count as not submitted, so the host can still start the flow
export const verificationStatus = (verification: ApiIdentityVerification | null): ApiVerificationStatus =>
  verification && STATUSES.includes(verification.status) ? verification.status : "not_submitted";
