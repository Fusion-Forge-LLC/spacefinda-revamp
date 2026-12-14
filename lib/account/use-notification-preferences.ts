"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { loadNotificationPreferences, updateNotificationPreferences } from "./actions";
import { DEFAULT_NOTIFICATION_PREFERENCES, type NotificationKey, type NotificationPreferences } from "./types";

// Loads the user's switches once, then saves each flip optimistically and rolls it back if the API refuses
export function useNotificationPreferences() {
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadNotificationPreferences()
      .then((res) => {
        if (cancelled) return;
        if (res.ok) setPrefs(res.data);
        else toast.error(res.message);
        // Even on failure, unlock the switches so a retry can happen by toggling
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async (key: NotificationKey, value: boolean) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    const res = await updateNotificationPreferences({ [key]: value }).catch(() => null);
    if (res?.ok) {
      setPrefs(res.data);
      toast("Preferences saved");
      return;
    }
    setPrefs((prev) => ({ ...prev, [key]: !value }));
    toast.error(res?.message ?? "Couldn't save your preferences. Please try again.");
  };

  return { prefs, loaded, toggle };
}
