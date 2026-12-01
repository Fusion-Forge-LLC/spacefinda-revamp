"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Bank } from "@/lib/api/types";
import type { HostBank } from "@/lib/dummy";
import SectionCard from "../section-card";
import BankChangeModal from "./bank-change-modal";
import RequestSubmittedModal from "./request-submitted-modal";

export default function BankAccountCard({
  bank,
  banks,
  email,
  pendingRequest,
}: {
  bank: HostBank;
  banks: Bank[];
  email?: string;
  // A change request that's still waiting for SpaceFinda to review it
  pendingRequest?: { reference: string; bankName: string; last4: string };
}) {
  const router = useRouter();
  const [isChangeOpen, setIsChangeOpen] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const { accountName, bankName, last4 } = bank;

  return (
    <SectionCard
      title="Bank account"
      action={
        <Button onClick={() => setIsChangeOpen(true)} disabled={!!pendingRequest} className="h-9 rounded-md px-4">
          Request change
        </Button>
      }
    >
      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-navy px-4 py-4 text-white">
        <div>
          <p className="text-sm font-medium">{accountName}</p>
          <p className="mt-1 text-xs text-white/70">{bankName} · Paystack verified account</p>
        </div>
        <p className="shrink-0 whitespace-nowrap text-sm tracking-widest">•••• •••• {last4}</p>
      </div>
      {pendingRequest ? (
        <p className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs md:text-sm leading-5 text-amber-800">
          <Clock className="mt-0.5 size-3.5 shrink-0" />
          Change to {pendingRequest.bankName} •••• {pendingRequest.last4} is under review (ref {pendingRequest.reference}). Payouts keep going to your{" "}
          {bankName} account until it&apos;s approved.
        </p>
      ) : (
        <p className="mt-4 text-xs md:text-sm leading-5 text-Text-body-text">
          Bank account changes are reviewed by SpaceFinda to protect against fraud. Request a change with your new account details and a valid
          government ID.
        </p>
      )}

      <BankChangeModal
        open={isChangeOpen}
        onOpenChange={setIsChangeOpen}
        banks={banks}
        onSubmitted={(reference) => {
          setSubmittedRef(reference);
          router.refresh();
        }}
      />
      <RequestSubmittedModal
        open={!!submittedRef}
        onOpenChange={(open) => !open && setSubmittedRef(null)}
        reference={submittedRef ?? ""}
        bankName={bankName}
        email={email}
      />
    </SectionCard>
  );
}
