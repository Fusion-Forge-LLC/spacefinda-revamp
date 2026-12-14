"use client";

import { useEffect } from "react";
import { trackApartmentView } from "@/lib/apartments/actions";

const VISITOR_KEY = "sf_visitor_id";

// Listings already counted in this tab. Module-level so React Strict Mode's double effect (and re-mounts while
// navigating around) can't send a second request; the backend also dedupes per day.
const tracked = new Set<string>();

// A random id made once per browser, used to count views for signed-out visitors
function visitorId(): string | undefined {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    // Storage blocked (private mode etc.): the server still counts signed-in users
    return undefined;
  }
}

// Renders nothing; counts one view when a listing page is shown
export default function TrackView({ id }: { id: string }) {
  useEffect(() => {
    if (tracked.has(id)) return;
    tracked.add(id);
    trackApartmentView(id, visitorId()).catch(() => {});
  }, [id]);

  return null;
}
