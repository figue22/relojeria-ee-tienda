import { SESSION_INACTIVITY_MS } from "./constants.ts";

export function isSessionExpiredByInactivity(
  now: Date,
  lastActivityAt: Date,
  inactivityMs: number = SESSION_INACTIVITY_MS,
): boolean {
  return now.getTime() - lastActivityAt.getTime() >= inactivityMs;
}

export function nextActivityTimestamp(now: Date): Date {
  return new Date(now.getTime());
}
