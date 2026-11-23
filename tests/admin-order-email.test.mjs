import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildAdminOrderBackupEmail,
  sendAdminOrderBackupEmail,
} from "../lib/email/admin-order-backup.ts";

const sample = {
  orderId: "ord_123",
  customerName: "Ana Pérez",
  customerPhone: "3001234567",
  deliveryLabel: "Recoger en el local",
  lines: [{ productName: "Reloj", colorName: "Negro", quantity: 1, unitPrice: 120000 }],
  total: 120000,
  adminOrderUrl: "https://example.com/admin/pedidos/ord_123",
};

test("buildAdminOrderBackupEmail includes required fields", () => {
  const email = buildAdminOrderBackupEmail(sample);
  assert.match(email.subject, /ord_123/);
  assert.match(email.text, /Ana Pérez/);
  assert.match(email.text, /3001234567/);
  assert.match(email.text, /Recoger en el local/);
  assert.match(email.text, /Reloj/);
  assert.match(email.text, /120\.000/);
  assert.match(email.text, /\/admin\/pedidos\/ord_123/);
  assert.match(email.html, /Ver detalle en admin/);
});

test("sendAdminOrderBackupEmail omits when config missing", async () => {
  const result = await sendAdminOrderBackupEmail(sample, { apiKey: "", to: "" });
  assert.deepEqual(result, { sent: false, reason: "missing_config" });
});

test("sendAdminOrderBackupEmail does not throw on send failure", async () => {
  const result = await sendAdminOrderBackupEmail(sample, {
    apiKey: "k",
    to: "admin@example.com",
    fetchFn: async () => /** @type {Response} */ ({ ok: false, status: 500 }),
  });
  assert.deepEqual(result, { sent: false, reason: "send_failed" });
});
