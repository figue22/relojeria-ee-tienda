import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateConfirmationSessionId,
  getConfirmationSessionExpiresAt,
  getConfirmationSessionCookieOptions,
  ORDER_CONFIRMATION_COOKIE,
} from "../lib/orders/confirmation-session.ts";

test("generateConfirmationSessionId returns long url-safe value", () => {
  const id = generateConfirmationSessionId(() => new Uint8Array(32).fill(9));
  assert.ok(id.length >= 32);
  assert.match(id, /^[A-Za-z0-9_-]+$/);
});

test("getConfirmationSessionExpiresAt caps at 2 hours or payment expiry", () => {
  const now = new Date("2026-01-01T10:00:00.000Z");
  const payment = new Date("2026-01-01T13:00:00.000Z");
  assert.equal(getConfirmationSessionExpiresAt(now, payment).toISOString(), "2026-01-01T12:00:00.000Z");
  const sooner = new Date("2026-01-01T11:00:00.000Z");
  assert.equal(getConfirmationSessionExpiresAt(now, sooner).toISOString(), sooner.toISOString());
});

test("cookie options are httpOnly and scoped", () => {
  const opts = getConfirmationSessionCookieOptions(new Date("2026-01-01T12:00:00.000Z"));
  assert.equal(ORDER_CONFIRMATION_COOKIE, "order_confirmation");
  assert.equal(opts.httpOnly, true);
  assert.equal(opts.sameSite, "lax");
  assert.equal(opts.path, "/pedido/confirmacion");
});
