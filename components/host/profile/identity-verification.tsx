import React from "react";
import Link from "next/link";
import { BadgeCheck, Clock, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getIdentityVerification } from "@/lib/verification/api";
import { verificationStatus } from "@/lib/verification/mappers";
import SectionCard from "../section-card";

// Reads the real status from GET /host/identity-verification; `isVerified` (the preview stage) is only the fallback
// when that call fails
export default async function IdentityVerification({ isVerified: fallbackVerified }: { isVerified: boolean }) {
  const verification = await getIdentityVerification();
  const status = verification ? verificationStatus(verification) : fallbackVerified ? "approved" : "not_submitted";
  const isVerified = status === "approved";

  const copy = {
    approved: { title: "Verified", description: "Your identity is confirmed. Your listings show the SpaceFinda Verified badge." },
    pending: { title: "Under review", description: "We're checking your documents. You'll hear from us by email or SMS within 24 hours." },
    rejected: {
      title: "Verification declined",
      description: verification?.rejectionReason?.trim() || "We couldn't verify your documents. Please send them again.",
    },
    not_submitted: { title: "Not yet verified", description: "Required to publish listings and receive payouts as an owner" },
  }[status];

  return (
    <SectionCard>
      <h2 className="text-base md:text-lg font-medium text-Text-dark">Identity verification</h2>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-containers text-primary">
          {isVerified ? <BadgeCheck className="size-5" /> : status === "pending" ? <Clock className="size-5" /> : <FileText className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm md:text-base font-medium text-Text-dark">{copy.title}</p>
          <p className="mt-1 text-xs md:text-sm text-Text-body-text">{copy.description}</p>
        </div>
        {(status === "not_submitted" || status === "rejected") && (
          <Button asChild className="h-10 px-4 max-md:w-full">
            <Link href="/host/verification">{status === "rejected" ? "Try again" : "Verify now"}</Link>
          </Button>
        )}
      </div>
    </SectionCard>
  );
}
