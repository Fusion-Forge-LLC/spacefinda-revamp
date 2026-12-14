"use server";

import { apiFetch } from "@/lib/api/client";
import { getToken } from "@/lib/auth/session";
import type { TrackViewResponse } from "@/lib/account/types";

const VISITOR_ID = /^[A-Za-z0-9_-]{8,64}$/;

// Counts one view of a listing page. Signed-in users are counted by their token, everyone else by the
// browser's visitorId. The backend dedupes per visitor per day and skips bots/owners, so the result is ignored.
// Never throws: a failed count must not affect the page.
export async function trackApartmentView(id: string, visitorId?: string): Promise<void> {
  try {
    if (!/^[a-f\d]{24}$/i.test(id)) return;
    const path = `/apartments/${encodeURIComponent(id)}/views`;
    const anonymous = visitorId && VISITOR_ID.test(visitorId) ? { visitorId } : undefined;

    if (await getToken()) {
      const res = await apiFetch<TrackViewResponse>(path, { method: "POST", body: {}, auth: true });
      // An expired token shouldn't lose the view; fall back to counting the browser
      if (res.ok || res.status !== 401) return;
    }
    if (anonymous) await apiFetch<TrackViewResponse>(path, { method: "POST", body: anonymous });
  } catch {
    // Fire-and-forget
  }
}
