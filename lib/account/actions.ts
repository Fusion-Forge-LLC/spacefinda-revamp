"use server";

import { apiFetch } from "@/lib/api/client";
import type { ApiResult, MessageResponse } from "@/lib/api/types";
import { clearSession } from "@/lib/auth/session";
import { getNotificationPreferences, toPreferences } from "./api";
import type { ChangePasswordInput, NotificationPreferences, NotificationPreferencesResponse } from "./types";

type Result<T = undefined> = ApiResult<T>;

const toMessage = (res: ApiResult<unknown>): Result => (res.ok ? { ok: true, data: undefined } : res);

// For the settings screens, which are client components
export async function loadNotificationPreferences(): Promise<Result<NotificationPreferences>> {
  return getNotificationPreferences();
}

// Send only the switches that changed; returns every switch as the backend now has it
export async function updateNotificationPreferences(changes: Partial<NotificationPreferences>): Promise<Result<NotificationPreferences>> {
  const res = await apiFetch<NotificationPreferencesResponse>("/user/me/notification-preferences", {
    method: "PATCH",
    body: changes,
    auth: true,
  });
  return res.ok ? { ok: true, data: toPreferences(res.data) } : res;
}

// A wrong current password comes back as a 400 with the backend's message
export async function changePassword(input: ChangePasswordInput): Promise<Result> {
  return toMessage(await apiFetch<MessageResponse>("/user/change-password", { method: "PATCH", body: input, auth: true }));
}

// Deletes the account for good, then drops the session cookie. The endpoint takes no body, so the reason picked
// in the flow isn't sent anywhere.
export async function deleteAccount(): Promise<Result> {
  const res = await apiFetch<MessageResponse>("/user/delete", { method: "DELETE", auth: true });
  if (res.ok) await clearSession();
  return toMessage(res);
}
