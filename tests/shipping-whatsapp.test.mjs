import test from "node:test";
import assert from "node:assert/strict";
import {
  buildShippingWhatsAppMessage,
  buildShippingWhatsAppUrl,
  buildShippingWhatsAppUrlForOrder,
} from "../lib/whatsapp/shipping-message.ts";

const baseInput = {
  orderId: "ord_123456",
  deliveryLabel: "Interrapidísimo - Bogotá, Cundinamarca",
  shippingGuide: "GUIA-123",
};

test("buildShippingWhatsAppMessage includes order, delivery and guide", () => {
  const message = buildShippingWhatsAppMessage(baseInput);
  assert.match(message, /ORD_1234/);
  assert.match(message, /Interrapidísimo/);
  assert.match(message, /GUIA-123/);
});

test("buildShippingWhatsAppMessage omits guide when absent", () => {
  const message = buildShippingWhatsAppMessage({ ...baseInput, shippingGuide: null });
  assert.doesNotMatch(message, /guía/i);
});

test("buildShippingWhatsAppUrl normalizes 10 and 12 digit phones", () => {
  const shortPhone = buildShippingWhatsAppUrl("300 123 4567", baseInput);
  const longPhone = buildShippingWhatsAppUrl("+57 300 123 4567", baseInput);
  assert.ok(shortPhone);
  assert.ok(longPhone);
  assert.match(shortPhone, /^https:\/\/wa\.me\/573001234567\?text=/);
  assert.equal(new URL(shortPhone).searchParams.get("text"), buildShippingWhatsAppMessage(baseInput));
  assert.match(longPhone, /^https:\/\/wa\.me\/573001234567\?text=/);
});

test("buildShippingWhatsAppUrl rejects invalid phones", () => {
  assert.equal(buildShippingWhatsAppUrl("123", baseInput), null);
  assert.equal(buildShippingWhatsAppUrl("", baseInput), null);
});

test("buildShippingWhatsAppUrlForOrder only returns link while shipped", () => {
  const order = {
    status: "SHIPPED",
    orderId: "ord_123456",
    customerPhone: "3001234567",
    deliveryMethod: "INTERRAPIDISIMO",
    customerCity: "Bogotá",
    customerDepartment: "Cundinamarca",
    shippingGuide: "GUIA-123",
  };
  const shippedUrl = buildShippingWhatsAppUrlForOrder(order);
  assert.ok(shippedUrl);
  assert.equal(
    new URL(shippedUrl).searchParams.get("text"),
    buildShippingWhatsAppMessage(baseInput),
  );
  assert.equal(buildShippingWhatsAppUrlForOrder({ ...order, status: "DELIVERED" }), null);
});
