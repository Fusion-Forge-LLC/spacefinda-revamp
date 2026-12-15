"use server";

import { apiFetch } from "@/lib/api/client";
import { getMyBookings } from "@/lib/booking/api";
import type { ApiGuestBooking, ApiResult, DataResponse, PaymentInit, PaymentProvider, PaymentVerification } from "@/lib/api/types";

// The booking starts pending and unpaid; the server works out the price
export async function createBooking(input: { apartmentId: string; checkIn: string; checkOut: string; guestsCount: number }): Promise<ApiResult<ApiGuestBooking>> {
  const res = await apiFetch<DataResponse<ApiGuestBooking>>("/booking", { method: "POST", body: input, auth: true });
  if (res.ok) return { ok: true, data: res.data.data };

  // A 409 is often the guest's own unpaid booking from an earlier attempt (e.g. they left Paystack); reuse it instead of blocking them
  if (res.status === 409) {
    const mine = (await getMyBookings()).find(
      (b) =>
        b.status === "pending" &&
        b.paymentStatus !== "paid" &&
        (typeof b.apartment === "string" ? b.apartment : b.apartment?._id) === input.apartmentId &&
        b.checkIn.slice(0, 10) === input.checkIn &&
        b.checkOut.slice(0, 10) === input.checkOut,
    );
    if (mine) return { ok: true, data: mine };
    console.error("[api] POST /booking 409:", JSON.stringify(res.body));
  }
  return res;
}

// Returns the provider's checkout page; the provider sends the guest back to the backend's PAYMENT_CALLBACK_URL
export async function initializePayment(bookingId: string, provider: PaymentProvider = "paystack"): Promise<ApiResult<PaymentInit>> {
  const res = await apiFetch<DataResponse<PaymentInit>>("/transaction/initialize", { method: "POST", body: { bookingId, provider }, auth: true });
  if (!res.ok) return res;

  // Swagger documents data.paymentUrl, but accept the provider's own field names in case the backend passes them through
  const data = (res.data?.data ?? {}) as Partial<PaymentInit> & Record<string, unknown>;
  const nested = (data.data ?? {}) as Record<string, unknown>;
  const paymentUrl = [data.paymentUrl, data.authorization_url, data.link, nested.authorization_url, nested.link].find(isHttpUrl);
  if (!paymentUrl) {
    // Without this check, assign(undefined) sends the guest to /listings/undefined
    console.error("[api] /transaction/initialize returned no payment URL:", JSON.stringify(res.data));
    return { ok: false, status: 502, message: "We couldn't open the payment page. Please try again in a moment." };
  }
  return { ok: true, data: { ...data, paymentUrl } as PaymentInit };
}

function isHttpUrl(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//.test(value);
}

// Asks the provider whether the payment went through; "pending" means call again in a few seconds.
// The verify response isn't documented (Swagger's PaymentVerifyResponse schema is missing), so the status is
// read from every place the backend might put it instead of only data.payment.status.
export async function verifyPayment(reference: string): Promise<ApiResult<PaymentVerification>> {
  const res = await apiFetch<unknown>(`/transaction/verify/${encodeURIComponent(reference)}`, { auth: true });

  if (!res.ok) {
    // Verifying a reference the backend (or the Paystack webhook) has already settled can come back as an error; the payment still went through
    if (res.status < 500 && ALREADY_PAID.test(res.message)) return { ok: true, data: { status: "success", booking: null } };
    console.error(`[api] verify ${reference} failed (${res.status}):`, JSON.stringify(res.body ?? res.message));
    return res;
  }

  const verification = readVerification(res.data);
  if (verification.status === "failed") console.error(`[api] verify ${reference} not successful:`, JSON.stringify(res.data));
  return { ok: true, data: verification };
}

const ALREADY_PAID = /already\s+(been\s+)?(verified|processed|paid|confirmed|successful)/i;
const SUCCESS = new Set(["success", "successful", "succeeded", "paid", "completed", "complete", "confirmed"]);
const PENDING = new Set(["pending", "processing", "ongoing", "queued", "initialized", "initiated"]);

type Obj = Record<string, unknown>;
const asObj = (v: unknown): Obj | undefined => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : undefined);

function readVerification(body: unknown): PaymentVerification {
  const root = asObj(body) ?? {};
  const data = asObj(root.data) ?? root;
  const payment = asObj(data.payment);
  const booking = (asObj(data.booking) as ApiGuestBooking | undefined) ?? null;

  // A paid booking settles it whatever the payment field says
  if (booking?.paymentStatus === "paid" || booking?.status === "confirmed" || booking?.status === "completed") {
    return { status: "success", booking, payment };
  }

  const candidates = [payment?.status, data.status, data.paymentStatus, asObj(data.data)?.status, root.status];
  const statuses = candidates.filter((v): v is string => typeof v === "string").map((v) => v.trim().toLowerCase());
  const status = statuses.some((v) => SUCCESS.has(v)) ? "success" : statuses.some((v) => PENDING.has(v)) ? "pending" : "failed";
  return { status, booking, payment };
}
