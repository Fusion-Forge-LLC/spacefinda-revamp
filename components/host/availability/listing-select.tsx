"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// The chosen listing lives in ?listing= so the server page loads that listing's calendar
export default function ListingSelect({ listings, value }: { listings: { id: string; title: string }[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Select value={value} onValueChange={(id) => router.push(`${pathname}?listing=${encodeURIComponent(id)}`)}>
      <SelectTrigger aria-label="Listing" className="h-11! w-full md:w-64 rounded-lg border-gray-200 bg-white">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {listings.map((listing) => (
          <SelectItem key={listing.id} value={listing.id}>
            {listing.title}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
