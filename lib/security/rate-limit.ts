import { createHmac } from "node:crypto";

export const ORDER_RATE_LIMIT_MAX = 5;
export const ORDER_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

export function getClientIp(headers: Pick<Headers, "get"> | null | undefined): string | null {
  if (!headers) return null;
  const forwarded = headers.get("x-forwarded-for");
  const raw = forwarded?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "";
  if (!raw) return null;
  if (raw.length > 100) return null;
  return raw;
}

export function hashRateLimitKey(value: string, secret: string): string | null {
  const normalized = value.trim();
  if (!normalized || !secret) return null;
  return createHmac("sha256", secret).update(normalized).digest("hex");
}

export function getRateLimitWindowStart(now: Date, windowMs = ORDER_RATE_LIMIT_WINDOW_MS): Date {
  return new Date(now.getTime() - windowMs);
}

export type RateLimitDecision = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds?: number;
};

export function evaluateRateLimitCount(
  countInWindow: number,
  max = ORDER_RATE_LIMIT_MAX,
): RateLimitDecision {
  const safeCount = Number.isFinite(countInWindow) ? Math.max(0, Math.floor(countInWindow)) : 0;
  const safeMax = Number.isFinite(max) ? Math.max(1, Math.floor(max)) : ORDER_RATE_LIMIT_MAX;
  if (safeCount >= safeMax) {
    return { allowed: false, remaining: 0 };
  }
  return { allowed: true, remaining: safeMax - safeCount };
}

export function getRetryAfterSeconds(now: Date, oldestInWindow: Date | null, windowMs = ORDER_RATE_LIMIT_WINDOW_MS): number {
  if (!oldestInWindow) return 1;
  const ms = oldestInWindow.getTime() + windowMs - now.getTime();
  return Math.max(1, Math.ceil(ms / 1000));
}

export function shouldBypassRateLimit(ip: string | null, nodeEnv?: string): boolean {
  const env = nodeEnv ?? process.env.NODE_ENV;
  return !ip && env !== "production";
}
