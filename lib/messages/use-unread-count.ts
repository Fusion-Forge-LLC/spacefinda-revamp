"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { fetchUnreadCount } from "./actions";

// One shared count for the sidebar and topbar badges, so both mounting at once costs a single request
let count = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function refreshUnreadCount() {
  inflight ??= fetchUnreadCount()
    .then((res) => {
      if (res.ok && res.data !== count) {
        count = res.data;
        listeners.forEach((l) => l());
      }
    })
    .catch(() => {})
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

// Re-checked on every navigation; the open chat also refreshes it after marking messages read
export function useUnreadCount() {
  const pathname = usePathname();
  const value = useSyncExternalStore(subscribe, () => count, () => 0);
  useEffect(() => {
    refreshUnreadCount();
  }, [pathname]);
  return value;
}

export const badgeLabel = (n: number) => (n > 9 ? "9+" : String(n));
