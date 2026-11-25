import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCustomerShippingEmail,
  sendCustomerShippingEmail,
} from "../lib/email/customer-shipping-email.ts";

const baseInput = {
  orderId: "ord_123456",
  customerEmail: "cliente@example.com",
  deliveryLabel: "Interrapidísimo - Bogotá, Cundinamarca",
  shippingGuide: "GUIA-123",
};

test("buildCustomerShippingEmail includes order, delivery and guide", () => {
  const email = buildCustomerShippingEmail(baseInput);
  assert.match(email.subject, /ORD_1234/);
  assert.match(email.text, /ORD_1234/);
  assert.match(email.text, /Interrapidísimo/);
  assert.match(email.text, /GUIA-123/);
  assert.match(email.html, /GUIA-123/);
});

test("buildCustomerShippingEmail omits guide line when absent", () => {
  const email = buildCustomerShippingEmail({ ...baseInput, shippingGuide: null });
  assert.doesNotMatch(email.text, /Guía:/);
  assert.doesNotMatch(email.html, /<strong>Guía:/);
});

test("sendCustomerShippingEmail omits config and recipient before fetching", async () => {
  const missingConfig = await sendCustomerShippingEmail(baseInput, { apiKey: "", from: "" });
  assert.deepEqual(missingConfig, { sent: false, reason: "missing_config" });

  const missingRecipient = await sendCustomerShippingEmail(
    { ...baseInput, customerEmail: null },
    { apiKey: "key", from: "relojeria@example.com" },
  );
  assert.deepEqual(missingRecipient, { sent: false, reason: "missing_recipient" });
});

test("sendCustomerShippingEmail does not throw on failure", async () => {
  const result = await sendCustomerShippingEmail(baseInput, {
    apiKey: "key",
    from: "relojeria@example.com",
    fetchFn: async () => /** @type {Response} */ ({ ok: false, status: 500 }),
  });
  assert.deepEqual(result, { sent: false, reason: "send_failed" });
});

test("sendCustomerShippingEmail sends through Resend", async () => {
  let body;
  const result = await sendCustomerShippingEmail(baseInput, {
    apiKey: "key",
    from: "relojeria@example.com",
    fetchFn: async (_url, options) => {
      body = JSON.parse(String(options?.body));
      return /** @type {Response} */ ({ ok: true, status: 200 });
    },
  });
  assert.deepEqual(result, { sent: true });
  assert.deepEqual(body.to, ["cliente@example.com"]);
  assert.match(body.subject, /ORD_1234/);
});
