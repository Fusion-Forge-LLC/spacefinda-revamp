// Server-side reads for the signed-in user's account settings
import { apiFetch } from "@/lib/api/client";
import type { ApiResult } from "@/lib/api/types";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_KEYS,
  type NotificationPreferences,
  type NotificationPreferencesResponse,
} from "./types";

// Fills any switch the backend left out with its documented default, and ignores keys we don't know
export function toPreferences(body: NotificationPreferencesResponse | null | undefined): NotificationPreferences {
  const raw = body?.data?.preferences ?? {};
  const prefs = { ...DEFAULT_NOTIFICATION_PREFERENCES };
  for (const key of NOTIFICATION_KEYS) {
    if (typeof raw[key] === "boolean") prefs[key] = raw[key];
  }
  return prefs;
}

export async function getNotificationPreferences(): Promise<ApiResult<NotificationPreferences>> {
  const res = await apiFetch<NotificationPreferencesResponse>("/user/me/notification-preferences", { auth: true });
  return res.ok ? { ok: true, data: toPreferences(res.data) } : res;
}
