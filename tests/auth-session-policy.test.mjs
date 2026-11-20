import test from "node:test";
import assert from "node:assert/strict";
import {
  isSessionExpiredByInactivity,
  nextActivityTimestamp,
} from "../lib/auth/session-policy.ts";
import { SESSION_INACTIVITY_MS } from "../lib/auth/constants.ts";

test("session is not expired before inactivity limit", () => {
  const last = new Date("2026-11-19T12:00:00.000Z");
  const now = new Date(last.getTime() + SESSION_INACTIVITY_MS - 1);
  assert.equal(isSessionExpiredByInactivity(now, last), false);
});

test("session expires at inactivity limit boundary", () => {
  const last = new Date("2026-11-19T12:00:00.000Z");
  const now = new Date(last.getTime() + SESSION_INACTIVITY_MS);
  assert.equal(isSessionExpiredByInactivity(now, last), true);
});

test("session is expired after inactivity limit", () => {
  const last = new Date("2026-11-19T12:00:00.000Z");
  const now = new Date(last.getTime() + SESSION_INACTIVITY_MS + 60_000);
  assert.equal(isSessionExpiredByInactivity(now, last), true);
});

test("nextActivityTimestamp returns timestamp for now", () => {
  const now = new Date("2026-11-19T12:05:00.000Z");
  const next = nextActivityTimestamp(now);
  assert.equal(next.getTime(), now.getTime());
});
