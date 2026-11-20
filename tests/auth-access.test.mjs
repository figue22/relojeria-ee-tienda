import test from "node:test";
import assert from "node:assert/strict";
import { canAccessAdmin } from "../lib/auth/access.ts";
import { SESSION_INACTIVITY_MS } from "../lib/auth/constants.ts";

test("rejects access without session", () => {
  const now = new Date("2026-11-19T12:00:00.000Z");
  assert.deepEqual(canAccessAdmin(null, now), {
    allowed: false,
    reason: "no-session",
  });
  assert.deepEqual(canAccessAdmin(undefined, now), {
    allowed: false,
    reason: "no-session",
  });
});

test("rejects access when session is expired by inactivity", () => {
  const last = new Date("2026-11-19T12:00:00.000Z");
  const now = new Date(last.getTime() + SESSION_INACTIVITY_MS);
  const session = { user: { email: "admin@example.com" }, lastActivityAt: last };
  assert.deepEqual(canAccessAdmin(session, now), {
    allowed: false,
    reason: "expired",
  });
});

test("allows access with valid non-expired session", () => {
  const last = new Date("2026-11-19T12:00:00.000Z");
  const now = new Date(last.getTime() + SESSION_INACTIVITY_MS - 1);
  const session = { user: { email: "admin@example.com" }, lastActivityAt: last };
  assert.deepEqual(canAccessAdmin(session, now), {
    allowed: true,
    reason: "ok",
  });
});
