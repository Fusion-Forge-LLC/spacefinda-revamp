"use server";

import { apiFetch } from "@/lib/api/client";
import type { ApiDamageClaim, ApiListing, ApiResult, BlockedDateToggle, DamageClaimInput, DataResponse, MessageResponse } from "@/lib/api/types";
import { getAvailability } from "@/lib/host/api";
import { blockedDays, toCalendarAvailability, type CalendarAvailability } from "@/lib/host/mappers";

type Result<T = undefined> = ApiResult<T>;

const listingPath = (id: string) => `/host/listings/${encodeURIComponent(id)}`;

async function listingCall(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<Result<ApiListing | null>> {
  const res = await apiFetch<DataResponse<ApiListing | null>>(path, { method, body, auth: true });
  return res.ok ? { ok: true, data: res.data.data ?? null } : res;
}

// Called once the host agrees to the terms; every later call needs the draft's _id
export async function createListingDraft(): Promise<Result<string>> {
  const res = await listingCall("/host/listings", "POST");
  if (!res.ok) return res;
  if (!res.data?._id) return { ok: false, status: 500, message: "Couldn't start your listing. Please try again." };
  return { ok: true, data: res.data._id };
}

// Next button: validated strictly and marks the step complete. Save and exit: saves whatever is valid and stays on the step.
export async function saveListingStep(id: string, step: number, body: Record<string, unknown>, saveAndExit = false): Promise<Result<ApiListing | null>> {
  return listingCall(`${listingPath(id)}/steps/${step}${saveAndExit ? "?saveAndExit=true" : ""}`, "PATCH", body);
}

// 422 means some steps are incomplete; `brokenSteps` lists them so the form can send the host back to the first
export async function submitListing(id: string): Promise<Result<ApiListing | null> & { brokenSteps?: number[] }> {
  const res = await listingCall(`${listingPath(id)}/submit`, "POST");
  if (res.ok || res.status !== 422) return res;
  const errors = (res.body as { errors?: Record<string, unknown> } | undefined)?.errors ?? {};
  const brokenSteps = Object.keys(errors).map(Number).filter(Boolean).sort((a, b) => a - b);
  return { ...res, brokenSteps };
}

const toMessage = (res: ApiResult<unknown>): Result => (res.ok ? { ok: true, data: undefined } : res);

export async function deleteListing(id: string): Promise<Result> {
  return toMessage(await apiFetch<MessageResponse>(listingPath(id), { method: "DELETE", auth: true }));
}

// The same endpoint pauses an active listing and resumes a paused one
export async function togglePauseListing(id: string): Promise<Result> {
  return toMessage(await apiFetch<MessageResponse>(`${listingPath(id)}/pause`, { method: "PATCH", auth: true }));
}

// Pulls a listing out of review; it goes back to being a draft
export async function withdrawListing(id: string): Promise<Result> {
  return toMessage(await apiFetch<MessageResponse>(`${listingPath(id)}/withdraw`, { method: "PATCH", auth: true }));
}

// For the Manage availability modal, which opens client-side
export async function loadAvailability(id: string): Promise<Result<CalendarAvailability>> {
  const availability = await getAvailability(id);
  return availability
    ? { ok: true, data: toCalendarAvailability(availability) }
    : { ok: false, status: 0, message: "Couldn't load this listing's calendar. Please try again." };
}

// One tap on the calendar: blocks a free date or unblocks a blocked one. Returns every blocked day afterwards.
// 409 means a guest has booked the date; 400 means it's in the past.
export async function toggleBlockedDate(id: string, date: string, reason?: string): Promise<Result<{ action: BlockedDateToggle["action"]; blocked: string[] }>> {
  const res = await apiFetch<DataResponse<BlockedDateToggle>>(`${listingPath(id)}/blocked-dates/toggle`, {
    method: "POST",
    body: reason ? { date, reason } : { date },
    auth: true,
  });
  return res.ok ? { ok: true, data: { action: res.data.data.action, blocked: blockedDays(res.data.data.blockedDates) } } : res;
}

// 409 means the booking isn't eligible (unpaid, guest never checked in, claim window over) or already has a claim
export async function raiseDamageClaim(bookingId: string, input: DamageClaimInput): Promise<Result<ApiDamageClaim>> {
  const res = await apiFetch<DataResponse<ApiDamageClaim>>(`/host/bookings/${encodeURIComponent(bookingId)}/damage-claim`, {
    method: "POST",
    body: input,
    auth: true,
  });
  if (res.ok) return { ok: true, data: res.data.data };
  if (res.status === 413) return { ...res, message: "One of the photos is larger than 5MB. Remove it and try again." };
  return res;
}
