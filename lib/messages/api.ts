// Server-side reads for booking chats. Like lib/host/api.ts, list reads return null on failure so pages can show an error/empty state.
import { apiFetch, unwrapList } from "@/lib/api/client";
import type { ApiResult } from "@/lib/api/types";
import { parseMessagesPage, parseUnreadCount } from "./mappers";
import type { ApiConversation, ApiMessagesPage, ChatRole, UnreadCount } from "./types";

export const chatPath = (bookingId: string) => `/messages/${encodeURIComponent(bookingId)}`;

// Most recent message first. 50 is the API's maximum page size; the inbox doesn't page yet.
export async function getConversations(params: { role?: ChatRole; unread?: boolean; page?: number; limit?: number } = {}): Promise<ApiConversation[] | null> {
  const query = new URLSearchParams({ page: String(params.page ?? 1), limit: String(params.limit ?? 50) });
  if (params.role) query.set("role", params.role);
  if (params.unread) query.set("unread", "true");
  const res = await apiFetch<unknown>(`/messages/conversations?${query}`, { auth: true });
  return res.ok ? unwrapList<ApiConversation>(res.data).filter((c) => c?.bookingId) : null;
}

export async function getUnreadCount(): Promise<UnreadCount | null> {
  const res = await apiFetch<unknown>("/messages/conversations/unread-count", { auth: true });
  return res.ok ? parseUnreadCount(res.data) : null;
}

// Latest messages, oldest first. Pass `before` (a message id) for the page older than it.
// Returns the full ApiResult so callers can tell a 404 (not this user's booking) from a network failure.
export async function getMessages(bookingId: string, params: { limit?: number; before?: string } = {}): Promise<ApiResult<ApiMessagesPage>> {
  const query = new URLSearchParams({ limit: String(params.limit ?? 50) });
  if (params.before) query.set("before", params.before);
  const res = await apiFetch<unknown>(`${chatPath(bookingId)}?${query}`, { auth: true });
  return res.ok ? { ok: true, data: parseMessagesPage(res.data) } : res;
}
