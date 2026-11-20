"use client";

import { useEffect } from "react";
import { SESSION_INACTIVITY_MS } from "@/lib/auth/constants";

export function AdminInactivityGuard() {
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    let lastPing = 0;

    const expire = () => {
      window.location.href = "/admin/login?reason=expired";
    };

    const reset = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(expire, SESSION_INACTIVITY_MS);

      const now = Date.now();
      if (now - lastPing > 30_000) {
        lastPing = now;
        fetch("/api/auth/session", { cache: "no-store" }).catch(() => {});
      }
    };

    const events: (keyof WindowEventMap)[] = [
      "mousemove",
      "keydown",
      "click",
      "scroll",
      "touchstart",
    ];

    events.forEach((event) => window.addEventListener(event, reset));
    reset();

    return () => {
      clearTimeout(timeoutId);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, []);

  return null;
}
