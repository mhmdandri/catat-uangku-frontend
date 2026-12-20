"use client";

import { useEffect } from "react";
import { useNotificationStore } from "@/store/useNotificationStore";

const POLL_INTERVAL_MS = 30_000;
const FOCUS_THROTTLE_MS = 10_000;

export function useNotificationPolling(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const triggerFetch = (respectThrottle: boolean) => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return;
      }
      const { lastFetchedUnreadAt, fetchUnreadCount } =
        useNotificationStore.getState();
      if (
        respectThrottle &&
        lastFetchedUnreadAt !== null &&
        Date.now() - lastFetchedUnreadAt < FOCUS_THROTTLE_MS
      ) {
        return;
      }
      void fetchUnreadCount();
    };

    // Initial sync as soon as user session is confirmed.
    triggerFetch(false);

    const intervalId = window.setInterval(() => {
      triggerFetch(false);
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        triggerFetch(true);
      }
    };

    const handleFocus = () => {
      triggerFetch(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [enabled]);
}
