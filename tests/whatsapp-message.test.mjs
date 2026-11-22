import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
} from "../lib/whatsapp/order-message.ts";

const baseInput = {
  orderId: "ord_123",
  lines: [
    { productName: "Reloj A", colorName: "Negro", quantity: 2, unitPrice: 150000 },
    { productName: "Reloj B", colorName: "Dorado", quantity: 1, unitPrice: 99000 },
  ],
  subtotal: 399000,
  shippingCost: 0,
  shippingCostConfirmed: true,
  total: 399000,
  deliveryMethod: "STORE_PICKUP",
  localDeliveryCity: null,
  customerName: "Ana Pérez",
  customerPhone: "3001234567",
  customerAddress: null,
  customerCity: null,
  customerDepartment: null,
  observations: null,
};

test("buildOrderWhatsAppMessage includes order id, lines, customer and store pickup", () => {
  const msg = buildOrderWhatsAppMessage(baseInput);
  assert.match(msg, /ord_123/);
  assert.match(msg, /Reloj A/);
  assert.match(msg, /Negro/);
  assert.match(msg, /x2/);
  assert.match(msg, /Reloj B/);
  assert.match(msg, /Ana Pérez/);
  assert.match(msg, /3001234567/);
  assert.match(msg, /recoger en el local/i);
});

test("buildOrderWhatsAppMessage for local delivery shows city, address, shipping and total", () => {
  const msg = buildOrderWhatsAppMessage({
    ...baseInput,
    deliveryMethod: "LOCAL_DELIVERY",
    localDeliveryCity: "MANIZALES",
    customerAddress: "Cra 23 #10-10",
    shippingCost: 6000,
    shippingCostConfirmed: true,
    total: 405000,
  });
  assert.match(msg, /Manizales/i);
  assert.match(msg, /Cra 23 #10-10/);
  assert.match(msg, /6[\.\s\u00A0]?000/);
  assert.match(msg, /405[\.\s\u00A0]?000/);
});

test("buildOrderWhatsAppMessage for Interrapidisimo indicates por confirmar and destination", () => {
  const msg = buildOrderWhatsAppMessage({
    ...baseInput,
    deliveryMethod: "INTERRAPIDISIMO",
    customerAddress: "Calle 1 #2-3",
    customerCity: "Bogotá",
    customerDepartment: "Cundinamarca",
    shippingCost: 0,
    shippingCostConfirmed: false,
    total: 399000,
  });
  assert.match(msg, /Interrapid/i);
  assert.match(msg, /por confirmar/i);
  assert.match(msg, /Bogotá/);
  assert.match(msg, /Cundinamarca/);
  assert.match(msg, /Calle 1 #2-3/);
  assert.match(msg, /399[\.\s\u00A0]?000/);
});

test("buildOrderWhatsAppMessage includes observations when provided", () => {
  const msg = buildOrderWhatsAppMessage({ ...baseInput, observations: "Llamar antes" });
  assert.match(msg, /Llamar antes/);
});

test("buildOrderWhatsAppMessage returns essential summary when exceeding max length", () => {
  const manyLines = Array.from({ length: 50 }, (_, i) => ({
    productName: `Producto con nombre bastante largo numero ${i}`,
    colorName: "Color",
    quantity: 1,
    unitPrice: 100000,
  }));
  const msg = buildOrderWhatsAppMessage({
    ...baseInput,
    lines: manyLines,
    subtotal: 5000000,
    total: 5000000,
    maxLength: 280,
  });
  assert.ok(msg.length <= 280);
  assert.match(msg, /ord_123/);
  assert.match(msg, /Ana Pérez/);
  assert.match(msg, /5[\.\s\u00A0]?000[\.\s\u00A0]?000/);
});

test("buildWhatsAppUrl builds wa.me link with encoded text", () => {
  const url = buildWhatsAppUrl("573014133930", "Hola pedido #1");
  assert.equal(url, "https://wa.me/573014133930?text=Hola%20pedido%20%231");
});
