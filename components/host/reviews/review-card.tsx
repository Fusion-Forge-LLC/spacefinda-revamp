"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Rating from "@/components/property-detail/rating";
import CharCount from "@/components/create-listing/char-count";
import { deleteReviewReply, replyToReview } from "@/lib/reviews/actions";
import type { HostReview } from "@/lib/reviews/types";

// The API allows 1000 characters; the design keeps replies to 500
const REPLY_MAX = 500;

export default function ReviewCard({ review }: { review: HostReview }) {
  const router = useRouter();
  const [reply, setReply] = useState(review.reply);
  const [isReplying, setIsReplying] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<"save" | "delete" | null>(null);

  // PUT both posts a new reply and replaces an existing one
  const postReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || pending) return;
    setPending("save");
    const res = await replyToReview(review.id, text);
    setPending(null);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setReply(res.data?.reply ?? text);
    setIsReplying(false);
    setDraft("");
    toast(reply ? "Reply updated" : "Reply posted. It's now visible on your listing");
    router.refresh();
  };

  const removeReply = async () => {
    if (pending) return;
    setPending("delete");
    const res = await deleteReviewReply(review.id);
    setPending(null);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setReply(undefined);
    toast("Reply removed");
    router.refresh();
  };

  const startEditing = () => {
    setDraft(reply ?? "");
    setIsReplying(true);
  };

  return (
    <article className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar size="lg">
            <AvatarImage src={review.renter.avatar} alt={review.renter.name} />
            <AvatarFallback>{review.renter.name[0]}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm md:text-base font-medium text-Text-dark">{review.renter.name}</p>
            <p className="text-xs text-Text-body-text">{review.date}</p>
          </div>
        </div>
        <Rating rating={review.rating} size={20} showNumber={false} showReviews={false} />
      </div>

      {review.listingTitle && (
        <span className="mt-3 inline-block rounded bg-text-Grey-Muted px-2 py-0.5 text-xs text-Text-body-text">{review.listingTitle}</span>
      )}

      <div className="mt-3 rounded-xl border border-gray-100 p-3 md:p-4">
        {/* The guest may have left stars only */}
        <p className="text-sm leading-6 text-Text-body-text">{review.comment ?? <span className="italic">No written comment</span>}</p>

        {isReplying ? (
          <form onSubmit={postReply} className="mt-3">
            <Textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={REPLY_MAX}
              aria-label={`Reply to ${review.renter.name}`}
              placeholder="Write a public reply. Thank the renter or respond to their feedback..."
              className="min-h-24 shadow-none placeholder:text-Grey-Pure-White"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <CharCount value={draft} max={REPLY_MAX} />
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setIsReplying(false)} disabled={!!pending} className="h-9 bg-text-Grey-Muted px-4">
                  Cancel
                </Button>
                <Button type="submit" disabled={!draft.trim() || !!pending} className="h-9 px-4">
                  {pending === "save" && <Loader2 className="size-4 animate-spin" />}
                  {reply ? "Save reply" : "Post reply"}
                </Button>
              </div>
            </div>
          </form>
        ) : reply ? (
          <div className="mt-3 rounded-lg border-l-2 border-primary bg-primary-containers px-3 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-primary">Your reply</p>
              <div className="flex gap-3 text-xs">
                <button type="button" onClick={startEditing} disabled={!!pending} className="text-primary underline underline-offset-2">
                  Edit
                </button>
                <button type="button" onClick={removeReply} disabled={!!pending} className="text-Text-body-text underline underline-offset-2">
                  {pending === "delete" ? "Removing…" : "Remove"}
                </button>
              </div>
            </div>
            <p className="mt-1 text-sm leading-6 text-Text-body-text">{reply}</p>
          </div>
        ) : (
          <button type="button" onClick={() => setIsReplying(true)} className="mt-3 text-sm font-medium text-primary underline underline-offset-2">
            Reply to this review
          </button>
        )}
      </div>
    </article>
  );
}
