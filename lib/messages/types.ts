// Booking chat: API shapes (from the spec) and the shapes the messages UI renders
import type { HostBookingStatus } from "@/lib/dummy";

// SendMessageRequest maxLength
export const MESSAGE_MAX = 2000;

export type ChatRole = "guest" | "host";

interface ApiPerson {
  _id: string;
  firstName?: string;
  lastName?: string;
}

export interface ApiMessage {
  _id: string;
  text: string;
  senderRole: ChatRole;
  // true if I wrote it
  mine?: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface ApiChat {
  role?: ChatRole;
  canSend?: boolean;
  closedReason?: string | null;
  guest?: ApiPerson | null;
  host?: ApiPerson | null;
  apartment?: { _id: string; title?: string | null } | null;
}

export interface ApiMessagesPage {
  messages: ApiMessage[];
  chat: ApiChat;
  hasMore: boolean;
  nextBefore: string | null;
}

export interface ApiConversation {
  // The chat is keyed by its booking
  bookingId: string;
  role?: ChatRole;
  otherPerson?: ApiPerson | null;
  apartment?: { _id: string; title?: string | null } | null;
  booking?: { _id: string; checkIn?: string; checkOut?: string; status?: "pending" | "confirmed" | "cancelled" | "completed" } | null;
  lastMessage?: { text?: string; senderRole?: ChatRole; sentAt?: string } | null;
  unreadCount?: number;
}

export interface UnreadCount {
  unreadMessages: number;
  unreadConversations: number;
}

// ---- UI shapes (plain data so they cross the server/client boundary) ----

export interface ConversationSummary {
  // Booking id; the chat's URL is /host/messages/{id}
  id: string;
  ref: string;
  renter: { name: string; avatar?: string };
  listingTitle: string;
  status?: HostBookingStatus;
  lastMessage?: { text: string; mine: boolean };
  // Relative label, e.g. "5 min ago"
  lastMessageAt: string;
  unread: number;
}

export interface ChatMessage {
  id: string;
  mine: boolean;
  text: string;
  // Separator label for the day it was sent, e.g. "Saturday 11 April 2026"
  day: string;
  time: string;
}

export interface ThreadBooking {
  id: string;
  ref: string;
  listingTitle: string;
  // Short, e.g. "26 Apr – 28 Apr"
  dates: string;
  dateRange: string;
  nights?: number;
  amount?: number;
  status?: HostBookingStatus;
}

export interface Thread {
  bookingId: string;
  renter: { name: string; avatar?: string; phone?: string };
  booking: ThreadBooking;
  messages: ChatMessage[];
  canSend: boolean;
  closedReason?: string;
  hasMore: boolean;
  nextBefore?: string;
}

// What the client gets back when it polls or loads older messages
export interface MessagesChunk {
  messages: ChatMessage[];
  canSend: boolean;
  closedReason?: string;
  hasMore: boolean;
  nextBefore?: string;
  // Messages from the other person that I haven't read yet
  hasUnreadIncoming: boolean;
}
