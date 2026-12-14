"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronRight, Loader2, SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/components/authentication/auth-provider";
import { cn, displayName } from "@/lib/utils";
import { loadMessages, markConversationRead, sendMessage } from "@/lib/messages/actions";
import { refreshUnreadCount } from "@/lib/messages/use-unread-count";
import { MESSAGE_MAX, type ChatMessage, type Thread } from "@/lib/messages/types";
import { BOOKING_STATUS } from "../bookings/booking-status";
import BookingDetailsModal from "./booking-details-modal";

// No push channel in the API, so the open chat checks for new messages on an interval
const POLL_MS = 15_000;

function DaySeparator({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-2 text-xs text-Text-body-text">
      <span className="h-px flex-1 bg-gray-100" />
      {label}
      <span className="h-px flex-1 bg-gray-100" />
    </div>
  );
}

function MessageBubble({ message, author }: { message: ChatMessage; author: { name: string; avatar?: string } }) {
  const isMine = message.mine;

  return (
    <div className={cn("flex gap-2", isMine ? "flex-row-reverse items-start" : "items-end")}>
      <Avatar className="size-8">
        {author.avatar && <AvatarImage src={author.avatar} alt={author.name} />}
        <AvatarFallback>{author.name[0]?.toUpperCase() || "?"}</AvatarFallback>
      </Avatar>
      <div
        className={cn(
          "max-w-[80%] rounded-lg px-3 py-2.5 text-sm leading-6 md:max-w-[65%] md:px-4 md:py-3",
          isMine ? "bg-primary text-white" : "bg-text-Grey-Muted text-Text-dark"
        )}
      >
        <p className="whitespace-pre-wrap wrap-break-word">{message.text}</p>
        <p className={cn("mt-1 text-xs", isMine ? "text-right text-white/80" : "text-Text-body-text")}>{message.time}</p>
      </div>
    </div>
  );
}

// Adds messages that aren't on screen yet, keeping the order oldest first
function merge(current: ChatMessage[], incoming: ChatMessage[], position: "before" | "after") {
  const seen = new Set(current.map((m) => m.id));
  const fresh = incoming.filter((m) => !seen.has(m.id));
  if (!fresh.length) return current;
  return position === "before" ? [...fresh, ...current] : [...current, ...fresh];
}

// Right pane of the messages page; the list and "Report a problem" live in MessagesShell
export default function ConversationThread({ thread }: { thread: Thread }) {
  const { bookingId, renter, booking } = thread;
  const router = useRouter();
  const { user } = useAuth();
  const me = { name: user ? displayName(user) : "You", avatar: user?.avatarUrl };

  const [messages, setMessages] = useState(thread.messages);
  const [chat, setChat] = useState({ canSend: thread.canSend, closedReason: thread.closedReason });
  const [older, setOlder] = useState({ hasMore: thread.hasMore, nextBefore: thread.nextBefore });
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Distance from the bottom to restore after older messages are added above
  const keepOffsetRef = useRef<number | null>(null);
  const status = booking.status ? BOOKING_STATUS[booking.status] : undefined;
  const lastId = messages[messages.length - 1]?.id;

  // Clears this chat's unread count; refreshes the list and badges only if something changed
  const markRead = useCallback(async () => {
    const res = await markConversationRead(bookingId);
    if (res.ok && res.data > 0) {
      refreshUnreadCount();
      router.refresh();
    }
  }, [bookingId, router]);

  useEffect(() => {
    markRead();
  }, [markRead]);

  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const res = await loadMessages(bookingId);
      if (!res.ok) return;
      setMessages((prev) => merge(prev, res.data.messages, "after"));
      setChat({ canSend: res.data.canSend, closedReason: res.data.closedReason });
      if (res.data.hasUnreadIncoming) markRead();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [bookingId, markRead]);

  // Keep the newest message in view on open and when one arrives; hold position when older ones load above
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (keepOffsetRef.current !== null) {
      el.scrollTop = el.scrollHeight - keepOffsetRef.current;
      keepOffsetRef.current = null;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [lastId, messages.length]);

  const loadOlder = async () => {
    if (!older.nextBefore || isLoadingOlder) return;
    setIsLoadingOlder(true);
    const res = await loadMessages(bookingId, older.nextBefore);
    setIsLoadingOlder(false);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    const el = scrollRef.current;
    if (el && res.data.messages.some((m) => !messages.some((c) => c.id === m.id))) keepOffsetRef.current = el.scrollHeight - el.scrollTop;
    setMessages((prev) => merge(prev, res.data.messages, "before"));
    setOlder({ hasMore: res.data.hasMore, nextBefore: res.data.nextBefore });
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isSending || !chat.canSend) return;
    setIsSending(true);
    const res = await sendMessage(bookingId, text);
    setIsSending(false);
    if (!res.ok) {
      toast.error(res.message);
      // 409: the booking was cancelled or isn't confirmed, so close the box
      if (res.status === 409) setChat({ canSend: false, closedReason: res.message });
      return;
    }
    setMessages((prev) => merge(prev, [res.data], "after"));
    setDraft("");
    // Moves this chat to the top of the list with the new last message
    router.refresh();
  };

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <Avatar className="size-9">
          {renter.avatar && <AvatarImage src={renter.avatar} alt={renter.name} />}
          <AvatarFallback>{renter.name[0]}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-Text-dark">{renter.name}</p>
          <p className="text-xs text-Text-body-text">Renter</p>
        </div>
      </div>

      <div className="flex items-center gap-3 bg-primary-containers px-4 py-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary">
          <CalendarDays className="size-4.5" strokeWidth={1.5} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-primary">{booking.listingTitle}</p>
          <p className="truncate text-xs text-primary/80">
            {[booking.dates, booking.ref].filter(Boolean).join(" · ")}
            {status && (
              <>
                {" · "}
                <span className={cn(booking.status === "cancelled" && "text-red-600")}>{status.label}</span>
              </>
            )}
          </p>
        </div>
        <button type="button" onClick={() => setIsBookingOpen(true)} className="flex shrink-0 items-center gap-1 text-xs md:text-sm text-primary">
          View booking
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
        {older.hasMore && (
          <button
            type="button"
            onClick={loadOlder}
            disabled={isLoadingOlder}
            className="mx-auto flex items-center gap-1.5 text-xs text-primary disabled:text-Text-body-text"
          >
            {isLoadingOlder && <Loader2 className="size-3.5 animate-spin" />}
            Load earlier messages
          </button>
        )}
        {messages.length === 0 && (
          <p className="m-auto max-w-72 text-center text-sm text-Text-body-text">
            {chat.canSend ? `No messages yet. Say hello to ${renter.name}.` : "No messages yet."}
          </p>
        )}
        {messages.map((message, i) => (
          <React.Fragment key={message.id}>
            {message.day !== messages[i - 1]?.day && <DaySeparator label={message.day} />}
            <MessageBubble message={message} author={message.mine ? me : renter} />
          </React.Fragment>
        ))}
      </div>

      <form onSubmit={send} className="px-4 pt-2 pb-3">
        <div className="flex items-center gap-2 rounded-full border border-gray-100 py-1.5 pr-1.5 pl-4 focus-within:border-primary">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={!chat.canSend}
            maxLength={MESSAGE_MAX}
            placeholder={chat.canSend ? "Type a message..." : chat.closedReason || "This chat is closed"}
            aria-label="Message"
            className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-Grey-Pure-White disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSending || !chat.canSend}
            aria-label="Send message"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors disabled:bg-primary-containers disabled:text-primary/40"
          >
            {isSending ? <Loader2 className="size-4 animate-spin" /> : <SendHorizontal className="size-4" />}
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] text-Text-body-text">
          Messages are only visible to you and your renter. SpaceFinda does not read your conversations.
        </p>
      </form>

      <BookingDetailsModal open={isBookingOpen} onOpenChange={setIsBookingOpen} thread={thread} />
    </section>
  );
}
