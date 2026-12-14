"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Small dropdown that writes its choice to one search param (keeping the others, e.g. ?period=),
// so the server page refetches that widget. Choosing `clearValue` removes the param instead.
export default function ParamSelect({
  param,
  value,
  options,
  label,
  clearValue,
  className,
}: {
  param: string;
  value: string;
  options: { value: string; label: string }[];
  label: string;
  clearValue?: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const onChange = (next: string) => {
    const query = new URLSearchParams(searchParams.toString());
    if (next === clearValue) query.delete(param);
    else query.set(param, next);
    router.push(query.size ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn("h-8! w-auto max-w-56 rounded-md border-gray-100 bg-white text-xs text-Text-dark", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
