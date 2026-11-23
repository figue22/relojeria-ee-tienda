import { test } from "node:test";
import assert from "node:assert/strict";
import { toPublicOrderConfirmation } from "../lib/orders/get-order-confirmation.ts";

test("toPublicOrderConfirmation exposes only public fields", () => {
  const dto = toPublicOrderConfirmation(/** @type {any} */ ({
    id: "ord_1",
    status: "PENDING_PAYMENT",
    totalAmount: 120000,
    shippingCost: 6000,
    shippingCostConfirmed: true,
    paymentExpiresAt: new Date("2026-11-22T20:00:00.000Z"),
    customerName: "Ana",
    customerPhone: "3001234567",
    customerAddress: "Calle 1 #2-3",
    items: [
      {
        quantity: 1,
        unitPrice: 114000,
        color: { name: "Negro" },
        product: { name: "Reloj" },
      },
    ],
  }));

  assert.deepEqual(Object.keys(dto).sort(), [
    "canceled",
    "items",
    "orderId",
    "paymentExpiresAt",
    "shippingCost",
    "shippingCostConfirmed",
    "status",
    "totalAmount",
  ]);
  assert.equal("customerPhone" in dto, false);
  assert.equal("customerAddress" in dto, false);
  assert.equal(dto.canceled, false);
});

test("toPublicOrderConfirmation marks canceled and keeps shipping unconfirmed", () => {
  const dto = toPublicOrderConfirmation(/** @type {any} */ ({
    id: "ord_2",
    status: "CANCELED",
    totalAmount: 50000,
    shippingCost: 0,
    shippingCostConfirmed: false,
    paymentExpiresAt: new Date("2026-11-22T20:00:00.000Z"),
    items: [],
  }));
  assert.equal(dto.canceled, true);
  assert.equal(dto.shippingCostConfirmed, false);
});
