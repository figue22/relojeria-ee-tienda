import test from "node:test";
import assert from "node:assert/strict";
import {
  formatRemainingTime,
  isOrderPaymentExpired,
  canAdvanceToStatus,
  getAllowedNextStatus,
  parseShippingCostInput,
  calculateOrderTotal,
  isValidOrderStatus,
  isOrderModifiable,
  resolveOrderItemImageUrl,
} from "../lib/admin/orders.ts";

test("isValidOrderStatus accepts known statuses", () => {
  assert.equal(isValidOrderStatus("PENDING_PAYMENT"), true);
  assert.equal(isValidOrderStatus("PAID"), true);
  assert.equal(isValidOrderStatus("NOPE"), false);
});

test("formatRemainingTime formats remaining and expired", () => {
  assert.equal(formatRemainingTime(0), "Vencido");
  assert.equal(formatRemainingTime(-1), "Vencido");
  assert.equal(formatRemainingTime(10 * 60000), "Vence en 10 min");
  assert.equal(formatRemainingTime(2 * 60 * 60000 + 10 * 60000), "Vence en 2 h 10 min");
  assert.equal(formatRemainingTime(2 * 60 * 60000), "Vence en 2 h");
});

test("isOrderPaymentExpired detects expiration", () => {
  const expires = new Date("2026-11-23T12:00:00.000Z");
  assert.equal(isOrderPaymentExpired(expires, new Date("2026-11-23T11:59:59.000Z")), false);
  assert.equal(isOrderPaymentExpired(expires, new Date("2026-11-23T12:00:00.000Z")), true);
});

test("canAdvanceToStatus enforces strict order", () => {
  assert.equal(getAllowedNextStatus("PENDING_PAYMENT"), "PAID");
  assert.equal(canAdvanceToStatus("PENDING_PAYMENT", "PAID"), true);
  assert.equal(canAdvanceToStatus("PENDING_PAYMENT", "IN_PREPARATION"), false);
  assert.equal(canAdvanceToStatus("PAID", "PENDING_PAYMENT"), false);
  assert.equal(canAdvanceToStatus("DELIVERED", "CANCELED"), false);
  assert.equal(canAdvanceToStatus("SHIPPED", "DELIVERED"), true);
  assert.equal(isOrderModifiable("SHIPPED"), true);
  assert.equal(isOrderModifiable("DELIVERED"), false);
  assert.equal(isOrderModifiable("CANCELED"), false);
});

test("parseShippingCostInput accepts non-negative integers", () => {
  assert.equal(parseShippingCostInput("6000"), 6000);
  assert.equal(parseShippingCostInput("0"), 0);
  assert.equal(parseShippingCostInput(5000), 5000);
  assert.equal(parseShippingCostInput("-1"), null);
  assert.equal(parseShippingCostInput("1.5"), null);
  assert.equal(parseShippingCostInput("abc"), null);
});

test("calculateOrderTotal sums item totals plus shipping", () => {
  const total = calculateOrderTotal([
    { unitPrice: 100000, quantity: 2 },
    { unitPrice: 50000, quantity: 1 },
  ], 6000);
  assert.equal(total, 256000);
});

test("resolveOrderItemImageUrl prefers snapshot and falls back to current image", () => {
  assert.equal(resolveOrderItemImageUrl("snapshot.jpg", "current.jpg"), "snapshot.jpg");
  assert.equal(resolveOrderItemImageUrl(null, "current.jpg"), "current.jpg");
  assert.equal(resolveOrderItemImageUrl("   ", "current.jpg"), "current.jpg");
  assert.equal(resolveOrderItemImageUrl(null, null), null);
});


