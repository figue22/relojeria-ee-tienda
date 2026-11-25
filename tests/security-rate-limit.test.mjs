import test from "node:test";
import assert from "node:assert/strict";
import {
  ORDER_RATE_LIMIT_MAX,
  ORDER_RATE_LIMIT_WINDOW_MS,
  evaluateRateLimitCount,
  getClientIp,
  getRateLimitWindowStart,
  getRetryAfterSeconds,
  hashRateLimitKey,
  shouldBypassRateLimit,
} from "../lib/security/rate-limit.ts";

test("getClientIp uses first forwarded ip and trims", () => {
  const headers = new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
  assert.equal(getClientIp(headers), "1.2.3.4");
});

test("getClientIp falls back to x-real-ip or null", () => {
  assert.equal(getClientIp(new Headers({ "x-real-ip": "9.9.9.9" })), "9.9.9.9");
  assert.equal(getClientIp(new Headers()), null);
  assert.equal(getClientIp(null), null);
});

test("hashRateLimitKey is deterministic and secret-dependent", () => {
  const a = hashRateLimitKey("1.2.3.4", "secret-a");
  const b = hashRateLimitKey("1.2.3.4", "secret-a");
  const c = hashRateLimitKey("1.2.3.4", "secret-b");
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a ?? "", /^[a-f0-9]{64}$/);
  assert.equal(hashRateLimitKey("", "secret"), null);
  assert.equal(hashRateLimitKey("1.2.3.4", ""), null);
});

test("evaluateRateLimitCount allows up to max and blocks 6th", () => {
  assert.deepEqual(evaluateRateLimitCount(0), { allowed: true, remaining: ORDER_RATE_LIMIT_MAX });
  assert.deepEqual(evaluateRateLimitCount(4), { allowed: true, remaining: 1 });
  assert.deepEqual(evaluateRateLimitCount(5), { allowed: false, remaining: 0 });
  assert.deepEqual(evaluateRateLimitCount(10), { allowed: false, remaining: 0 });
});

test("window and retry helpers compute rolling window", () => {
  const now = new Date("2026-11-25T12:00:00.000Z");
  const start = getRateLimitWindowStart(now, ORDER_RATE_LIMIT_WINDOW_MS);
  assert.equal(start.toISOString(), "2026-11-25T11:00:00.000Z");
  const oldest = new Date("2026-11-25T11:30:10.000Z");
  assert.equal(getRetryAfterSeconds(now, oldest, ORDER_RATE_LIMIT_WINDOW_MS), 1810);
  assert.equal(getRetryAfterSeconds(now, null), 1);
});

test("shouldBypassRateLimit only for missing ip outside production", () => {
  assert.equal(shouldBypassRateLimit(null, "development"), true);
  assert.equal(shouldBypassRateLimit(null, "test"), true);
  assert.equal(shouldBypassRateLimit(null, "production"), false);
  assert.equal(shouldBypassRateLimit("1.2.3.4", "production"), false);
});
