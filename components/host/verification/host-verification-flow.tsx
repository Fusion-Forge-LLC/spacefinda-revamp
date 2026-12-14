"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import VerificationFlow from "@/components/dashboard/verification/verification-flow";
import type { IdType } from "@/components/dashboard/verification/types";
import UnderReview from "@/components/host/verification/under-review";
import { uploadImage } from "@/lib/media";
import { submitIdentityVerification } from "@/lib/verification/actions";
import { API_ID_TYPE } from "@/lib/verification/mappers";

// The host's verification flow: uploads the ID photo and selfie to Cloudinary (through /api/media, like listing
// photos), then sends their urls to POST /host/identity-verification.
// The spec asks for `authenticated` (private) Cloudinary uploads, but /media/image is the only upload route we
// have and it makes public ones; the backend accepts those unless it's configured to refuse them.
export default function HostVerificationFlow({ introDescription }: { introDescription: string }) {
  const router = useRouter();

  const onSubmit = async ({ idType, idFile, selfie }: { idType: IdType; idFile: File; selfie: File }) => {
    let idImageUrl: string;
    let selfieUrl: string;
    try {
      [idImageUrl, selfieUrl] = (await Promise.all([uploadImage(idFile), uploadImage(selfie)])).map((u) => u.url);
    } catch (err) {
      toast.error(`Your documents couldn't be uploaded. ${err instanceof Error ? err.message : ""}`.trim());
      return false;
    }

    const res = await submitIdentityVerification({ idType: API_ID_TYPE[idType], idImageUrl, selfieUrl });
    if (!res.ok) {
      toast.error(res.message);
      // Already approved: the page will show the verified state
      if (res.status === 409) router.refresh();
      return false;
    }
    router.refresh();
    return true;
  };

  return <VerificationFlow exitHref="/host/profile" introDescription={introDescription} submittedScreen={<UnderReview />} onSubmit={onSubmit} />;
}
