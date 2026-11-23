import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { createOrderFromCart } from "../lib/orders/create-order.ts";
import { cancelAdminOrder, markOrderAsPaid } from "../lib/admin/orders.ts";

if (!process.env.DATABASE_URL && existsSync(".env")) {
  const env = readFileSync(".env", "utf8");
  for (const line of env.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (key && !process.env[key]) process.env[key] = value;
  }
}
const hasDb = !!process.env.DATABASE_URL;
function checkout() {
  return { customerName: "Ana", customerPhone: "3001234567", customerEmail: null, observations: null, dataConsentAccepted: true, delivery: { method: "STORE_PICKUP" }, customerAddress: null, customerCity: null, customerDepartment: null };
}

test("cancel restocks even when product is inactive and concurrent cancel/paid has single effect", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_race2`;
  let brandId, productId, colorId, orderId;
  try {
    const brand = await prisma.brand.create({ data: { name: `Marca Race ${suffix}` } }); brandId = brand.id;
    const product = await prisma.product.create({ data: { name: `Prod Race ${suffix}`, description: "d", price: 100000, imageUrl: "https://placehold.co/1", active: true, brandId } }); productId = product.id;
    const color = await prisma.color.create({ data: { name: "Negro", stock: 1, productId } }); colorId = color.id;
    const created = await createOrderFromCart(prisma, { cartItems: [{ colorId, quantity: 1 }], checkout: checkout(), now: new Date("2026-11-23T12:00:00.000Z") });
    assert.equal(created.ok, true); orderId = created.orderId;
    await prisma.product.update({ where: { id: productId }, data: { active: false } });

    const [c, p] = await Promise.all([
      cancelAdminOrder(prisma, { orderId, now: new Date("2026-11-23T12:10:00.000Z") }),
      markOrderAsPaid(prisma, { orderId, adminId: "admin_test", now: new Date("2026-11-23T12:10:00.000Z") }),
    ]);
    const oks = [c, p].filter(r => r.ok).length;
    assert.equal(oks, 1);
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    const colorAfter = await prisma.color.findUnique({ where: { id: colorId } });
    if (order?.status === "CANCELED") assert.equal(colorAfter?.stock, 1);
    if (order?.status === "PAID") assert.equal(colorAfter?.stock, 0);
  } finally {
    if (orderId) { await prisma.orderItem.deleteMany({ where: { orderId } }); await prisma.order.deleteMany({ where: { id: orderId } }); }
    if (productId) { await prisma.color.deleteMany({ where: { productId } }); await prisma.product.deleteMany({ where: { id: productId } }); }
    if (brandId) await prisma.brand.deleteMany({ where: { id: brandId } });
    await prisma.$disconnect();
  }
});
