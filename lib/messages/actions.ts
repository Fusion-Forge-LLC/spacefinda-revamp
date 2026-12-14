"use server";

import { apiFetch } from "@/lib/api/client";
import type { ApiResult } from "@/lib/api/types";
import { chatPath, getMessages, getUnreadCount } from "./api";
import { toChatMessage, toMessagesChunk } from "./mappers";
import { MESSAGE_MAX, type ApiMessage, type ChatMessage, type MessagesChunk } from "./types";

// For the unread badge in the host sidebar/topbar
export async function fetchUnreadCount(): Promise<ApiResult<number>> {
  const count = await getUnreadCount();
  return count ? { ok: true, data: count.unreadMessages } : { ok: false, status: 0, message: "Couldn't load unread messages." };
}

// Polling for new messages (no `before`) or loading the page older than `before`
export async function loadMessages(bookingId: string, before?: string): Promise<ApiResult<MessagesChunk>> {
  const res = await getMessages(bookingId, { before });
  return res.ok ? { ok: true, data: toMessagesChunk(res.data) } : res;
}

// 409 means the booking isn't confirmed yet or was cancelled, so the chat is closed
export async function sendMessage(bookingId: string, text: string): Promise<ApiResult<ChatMessage>> {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, status: 400, message: "Type a message first." };
  if (trimmed.length > MESSAGE_MAX) return { ok: false, status: 400, message: `Messages can be up to ${MESSAGE_MAX} characters.` };

  const res = await apiFetch<{ data?: ApiMessage | ApiMessage[] }>(chatPath(bookingId), { method: "POST", body: { text: trimmed }, auth: true });
  if (!res.ok) return res.status === 409 ? { ...res, message: res.message || "This chat is closed." } : res;

  // Spec says data is the new message; tolerate an array too. If it's missing, show what was sent so the UI doesn't drop it.
  const data = res.data?.data;
  const sent = Array.isArray(data) ? data[data.length - 1] : data;
  return {
    ok: true,
    data: toChatMessage(sent?._id ? { ...sent, mine: true } : { _id: `local-${Date.now()}`, text: trimmed, senderRole: "host", mine: true, createdAt: new Date().toISOString() }),
  };
}

// Marks what the other person sent as read; returns how many were marked
export async function markConversationRead(bookingId: string): Promise<ApiResult<number>> {
  const res = await apiFetch<{ data?: { marked?: number } }>(`${chatPath(bookingId)}/read`, { method: "POST", auth: true });
  return res.ok ? { ok: true, data: Number(res.data?.data?.marked) || 0 } : res;
}
