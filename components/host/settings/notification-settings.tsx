"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useNotificationPreferences } from "@/lib/account/use-notification-preferences";
import type { NotificationKey } from "@/lib/account/types";

type Pref = { key: string; title: string; description: string; defaultOn?: boolean; locked?: boolean };

// Keys are the API's notification-preference names; defaults come from the API
const ALERTS: (Pref & { key: NotificationKey })[] = [
  { key: "bookingConfirmed", title: "New booking confirmed", description: "Email and SMS when a renter books your space" },
  { key: "newMessage", title: "New message from renter", description: "Email and SMS when a renter sends you a message" },
  { key: "checkInReminder", title: "Check-in reminder", description: "Reminder 24 hours before a renter checks in" },
  { key: "payoutReleased", title: "Payout released", description: "Confirmation when your payout has been sent" },
  { key: "damageClaimWindowAlert", title: "Damage claim window alert", description: "Alert when a claim window is about to close" },
  { key: "newReview", title: "New review posted", description: "Notification when a renter leaves a review" },
  { key: "bookingCancellation", title: "Booking cancellation", description: "Alert if a renter cancels a confirmed booking" },
  { key: "platformUpdates", title: "SpaceFinda platform updates", description: "New features, policy changes, and announcements" },
];

// The design stops at this section's heading, so the channels follow the renter account settings.
// The API has no per-channel switches, so these stay local to the page.
const CHANNELS = [
  { key: "email", title: "Email notifications", description: "Booking alerts, payout confirmations and reminders by email.", defaultOn: true },
  {
    key: "sms",
    title: "SMS notifications",
    description: "OTP codes and critical security alerts. Required for account security and cannot be disabled.",
    defaultOn: true,
    locked: true,
  },
];


function PrefRows({
  prefs,
  values,
  onToggle,
  disabled,
}: {
  prefs: Pref[];
  values: Record<string, boolean>;
  onToggle: (key: string, value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      {prefs.map((p) => (
        <div key={p.key} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="text-sm md:text-base font-medium text-Text-dark">{p.title}</p>
            <p className="mt-0.5 text-xs md:text-sm text-Text-body-text">{p.description}</p>
          </div>
          <Switch
            checked={values[p.key]}
            disabled={p.locked || disabled}
            onCheckedChange={(value) => onToggle(p.key, value)}
            aria-label={p.title}
            className="h-6 w-10.5 shrink-0 data-disabled:opacity-100 [&>span]:size-5"
          />
        </div>
      ))}
    </div>
  );
}

export default function NotificationSettings() {
  const { prefs, loaded, toggle: toggleAlert } = useNotificationPreferences();
  const [channels, setChannels] = useState<Record<string, boolean>>(Object.fromEntries(CHANNELS.map((p) => [p.key, p.defaultOn])));

  const toggleChannel = (key: string, value: boolean) => {
    setChannels((prev) => ({ ...prev, [key]: value }));
    toast("Preferences saved");
  };

  return (
    <div>
      <PrefRows prefs={ALERTS} values={prefs} onToggle={(key, value) => toggleAlert(key as NotificationKey, value)} disabled={!loaded} />

      <h2 className="mt-6 text-base md:text-lg font-medium text-Text-dark">Notification preferences</h2>
      <p className="mt-1 text-sm text-Text-body-text">Choose how and when you want to hear from SpaceFinda.</p>
      <div className="mt-2">
        <PrefRows prefs={CHANNELS} values={channels} onToggle={toggleChannel} />
      </div>
    </div>
  );
}
