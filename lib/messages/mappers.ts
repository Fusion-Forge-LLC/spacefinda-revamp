// API chat shapes -> messages UI shapes. Kept free of server-only imports so it can run on either side.
import type { ApiHostBooking } from "@/lib/api/types";
import type { HostBookingStatus } from "@/lib/dummy";
import type {
  ApiChat,
  ApiConversation,
  ApiMessage,
  ApiMessagesPage,
  ChatMessage,
  ConversationSummary,
  MessagesChunk,
  Thread,
  ThreadBooking,
  UnreadCount,
} from "./types";

// Everyone using SpaceFinda is in Nigeria; pinning the zone keeps server- and client-rendered times identical
const TIME_ZONE = "Africa/Lagos";
const dayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const shortDateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short" });
const longDateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short", day: "numeric", month: "short", year: "numeric" });

const toDate = (iso?: string | null) => {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

export const bookingRef = (id: string) => `SFB-${id.slice(-8).toUpperCase()}`;

const personName = (person?: { firstName?: string; lastName?: string } | null, fallback = "Renter") =>
  [person?.firstName, person?.lastName].filter(Boolean).join(" ").trim() || fallback;

// "just now", "5 min ago", "3 h ago", "Yesterday", then the date
export function relativeTime(iso?: string, now = new Date()) {
  const date = toDate(iso);
  if (!date) return "";
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  if (minutes < 48 * 60) return "Yesterday";
  return shortDateFormat.format(date);
}

// The chat only sends the booking's raw status; work out the dashboard stage from the dates like the bookings page does
export function bookingStage(status?: string, checkIn?: string, checkOut?: string, now = new Date()): HostBookingStatus | undefined {
  if (status === "cancelled") return "cancelled";
  if (status === "completed") return "completed";
  const start = toDate(checkIn);
  const end = toDate(checkOut);
  if (!start || !end) return status ? "upcoming" : undefined;
  if (now < start) return "upcoming";
  return now < end ? "active" : "completed";
}

export function toConversationSummary(c: ApiConversation): ConversationSummary {
  const last = c.lastMessage;
  return {
    id: c.bookingId,
    ref: bookingRef(c.bookingId),
    renter: { name: personName(c.otherPerson) },
    listingTitle: c.apartment?.title ?? "Your listing",
    status: bookingStage(c.booking?.status, c.booking?.checkIn, c.booking?.checkOut),
    lastMessage: last?.text ? { text: last.text, mine: !!c.role && last.senderRole === c.role } : undefined,
    lastMessageAt: relativeTime(last?.sentAt),
    unread: c.unreadCount ?? 0,
  };
}

export function toChatMessage(m: ApiMessage, myRole?: string): ChatMessage {
  const date = toDate(m.createdAt) ?? new Date();
  return {
    id: m._id,
    // `mine` is documented; fall back to comparing roles in case it's missing
    mine: m.mine ?? (!!myRole && m.senderRole === myRole),
    text: m.text,
    day: dayFormat.format(date),
    time: timeFormat.format(date),
  };
}

// GET /messages/{id} documents chat and pagination next to data; also accept them nested inside data
export function parseMessagesPage(body: unknown): ApiMessagesPage {
  const root = (body ?? {}) as { data?: unknown; chat?: ApiChat; pagination?: { hasMore?: boolean; nextBefore?: string | null } };
  const nested = (root.data && !Array.isArray(root.data) ? root.data : {}) as {
    messages?: unknown;
    chat?: ApiChat;
    pagination?: { hasMore?: boolean; nextBefore?: string | null };
  };
  const list = Array.isArray(body) ? body : Array.isArray(root.data) ? root.data : nested.messages;
  const messages = Array.isArray(list) ? (list as ApiMessage[]) : [];
  const pagination = root.pagination ?? nested.pagination ?? {};
  return {
    messages: messages.filter((m) => m && m._id),
    chat: root.chat ?? nested.chat ?? {},
    hasMore: !!pagination.hasMore,
    nextBefore: pagination.nextBefore ?? null,
  };
}

export function toMessagesChunk(page: ApiMessagesPage): MessagesChunk {
  const messages = page.messages.map((m) => toChatMessage(m, page.chat.role));
  return {
    messages,
    // Spec: the box is enabled only when canSend is true; if the field is missing, let the API decide on send (409)
    canSend: page.chat.canSend ?? true,
    closedReason: page.chat.closedReason ?? undefined,
    hasMore: page.hasMore,
    nextBefore: page.nextBefore ?? undefined,
    hasUnreadIncoming: page.messages.some((m, i) => !messages[i].mine && !m.readAt),
  };
}

// The thread page combines the chat with the host's booking detail (amount, phone, avatar), which may be missing
export function toThread(bookingId: string, page: ApiMessagesPage, booking: ApiHostBooking | null): Thread {
  const chunk = toMessagesChunk(page);
  const guest = booking?.guest;
  const checkIn = toDate(booking?.checkIn);
  const checkOut = toDate(booking?.checkOut);
  const threadBooking: ThreadBooking = {
    id: bookingId,
    ref: bookingRef(bookingId),
    listingTitle: page.chat.apartment?.title ?? booking?.apartment?.title ?? "Your listing",
    dates: checkIn && checkOut ? `${shortDateFormat.format(checkIn)} – ${shortDateFormat.format(checkOut)}` : "",
    dateRange: checkIn && checkOut ? `${longDateFormat.format(checkIn)} – ${longDateFormat.format(checkOut)}` : "",
    nights: booking?.pricing?.nights,
    // What the host earns if the API sends it, otherwise what the guest paid
    amount: booking?.earning ?? booking?.pricing?.total ?? booking?.payment?.amount,
    status: booking ? booking.stage : undefined,
  };
  return {
    messages: chunk.messages,
    canSend: chunk.canSend,
    closedReason: chunk.closedReason,
    hasMore: chunk.hasMore,
    nextBefore: chunk.nextBefore,
    bookingId,
    renter: {
      name: page.chat.guest ? personName(page.chat.guest) : guest?.fullName ?? guest?.fullname ?? "Renter",
      avatar: guest?.avatarUrl ?? guest?.avatar ?? undefined,
      phone: guest?.phone,
    },
    booking: threadBooking,
  };
}

export function parseUnreadCount(body: unknown): UnreadCount {
  const data = ((body as { data?: Partial<UnreadCount> } | null)?.data ?? body ?? {}) as Partial<UnreadCount>;
  return { unreadMessages: Number(data.unreadMessages) || 0, unreadConversations: Number(data.unreadConversations) || 0 };
}
