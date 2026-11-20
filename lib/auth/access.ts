import { isSessionExpiredByInactivity } from "./session-policy.ts";
import { SESSION_INACTIVITY_MS } from "./constants.ts";

export type AdminAccessResult = {
  allowed: boolean;
  reason: "no-session" | "expired" | "ok";
};

export function canAccessAdmin(
  session: unknown,
  now: Date,
  inactivityMs: number = SESSION_INACTIVITY_MS,
): AdminAccessResult {
  if (!session || typeof session !== "object") {
    return { allowed: false, reason: "no-session" };
  }

  const user = (session as { user?: unknown }).user;
  const hasIdentity =
    !!user && typeof user === "object" && "id" in (user as object);

  const raw = (session as { lastActivityAt?: unknown }).lastActivityAt;
  const lastActivityAt =
    raw instanceof Date
      ? raw
      : typeof raw === "number"
        ? new Date(raw)
        : null;

  if (!lastActivityAt || Number.isNaN(lastActivityAt.getTime())) {
    return hasIdentity
      ? { allowed: true, reason: "ok" }
      : { allowed: false, reason: "no-session" };
  }

  if (isSessionExpiredByInactivity(now, lastActivityAt, inactivityMs)) {
    return { allowed: false, reason: "expired" };
  }

  return { allowed: true, reason: "ok" };
}
