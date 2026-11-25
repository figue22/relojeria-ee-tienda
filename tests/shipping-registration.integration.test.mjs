import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { createOrderFromCart } from "../lib/orders/create-order.ts";
import {
  advanceAdminOrderStatus,
  markOrderAsPaid,
  recordShippingRegistration,
} from "../lib/admin/orders.ts";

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

function checkout(overrides = {}) {
  return {
    customerName: "Ana Pérez",
    customerPhone: "3001234567",
    customerEmail: "cliente@example.com",
    observations: null,
    dataConsentAccepted: true,
    delivery: { method: "INTERRAPIDISIMO" },
    customerAddress: "Calle 1 #2-3",
    customerCity: "Bogotá",
    customerDepartment: "Cundinamarca",
    ...overrides,
  };
}

async function createFixture(prisma, suffix) {
  const brand = await prisma.brand.create({ data: { name: `Marca Envio ${suffix}` } });
  const product = await prisma.product.create({
    data: {
      name: `Producto Envio ${suffix}`,
      description: "desc",
      price: 100000,
      imageUrl: "https://placehold.co/600x600/png?text=Envio",
      active: true,
      brandId: brand.id,
    },
  });
  const color = await prisma.color.create({ data: { name: "Negro", stock: 5, productId: product.id } });
  return { brandId: brand.id, productId: product.id, colorId: color.id };
}

async function cleanup(prisma, fixture, orderIds = []) {
  if (orderIds.length > 0) {
    await prisma.orderConfirmationSession.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  }
  if (fixture?.productId) {
    await prisma.color.deleteMany({ where: { productId: fixture.productId } });
    await prisma.product.deleteMany({ where: { id: fixture.productId } });
  }
  if (fixture?.brandId) await prisma.brand.deleteMany({ where: { id: fixture.brandId } });
}

async function createPreparingOrder(prisma, fixture, suffix, checkoutOverrides = {}) {
  const created = await createOrderFromCart(prisma, {
    cartItems: [{ colorId: fixture.colorId, quantity: 1 }],
    checkout: checkout(checkoutOverrides),
    now: new Date("2026-11-26T12:00:00.000Z"),
  });
  assert.equal(created.ok, true);
  const paid = await markOrderAsPaid(prisma, {
    orderId: created.orderId,
    adminId: "admin_x",
    shippingCostInput: "15000",
    now: new Date("2026-11-26T12:10:00.000Z"),
  });
  assert.equal(paid.ok, true);
  const preparing = await advanceAdminOrderStatus(prisma, {
    orderId: created.orderId,
    nextStatus: "IN_PREPARATION",
    now: new Date("2026-11-26T12:20:00.000Z"),
  });
  assert.equal(preparing.ok, true);
  return created.orderId;
}

test("recordShippingRegistration transitions and corrects guide without changing delivery method", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_ship`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    orderId = await createPreparingOrder(prisma, fixture, suffix);
    const before = await prisma.order.findUnique({ where: { id: orderId } });

    const recorded = await recordShippingRegistration(prisma, {
      orderId,
      guide: "  GUIA  456  ",
      now: new Date("2026-11-26T13:00:00.000Z"),
    });
    assert.equal(recorded.ok, true);
    assert.equal(recorded.transitioned, true);

    const shipped = await prisma.order.findUnique({ where: { id: orderId } });
    assert.equal(shipped?.status, "SHIPPED");
    assert.equal(shipped?.shippingGuide, "GUIA 456");
    assert.equal(shipped?.deliveryMethod, "INTERRAPIDISIMO");
    assert.equal(shipped?.shippedAt?.toISOString(), "2026-11-26T13:00:00.000Z");
    assert.equal(Number(shipped?.totalAmount), Number(before?.totalAmount));
    assert.equal((await prisma.color.findUnique({ where: { id: fixture.colorId } }))?.stock, 4);

    const corrected = await recordShippingRegistration(prisma, {
      orderId,
      guide: "GUIA-999",
      now: new Date("2026-11-26T14:00:00.000Z"),
    });
    assert.equal(corrected.ok, true);
    assert.equal(corrected.transitioned, false);

    const after = await prisma.order.findUnique({ where: { id: orderId } });
    assert.equal(after?.status, "SHIPPED");
    assert.equal(after?.deliveryMethod, "INTERRAPIDISIMO");
    assert.equal(after?.shippingGuide, "GUIA-999");
    assert.equal(after?.shippedAt?.toISOString(), "2026-11-26T13:00:00.000Z");
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});

test("recordShippingRegistration rejects guide for local delivery and invalid status", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_invship`;
  let fixture; let interOrderId; let localOrderId;
  try {
    fixture = await createFixture(prisma, suffix);
    interOrderId = await createPreparingOrder(prisma, fixture, suffix);
    localOrderId = await createPreparingOrder(prisma, fixture, `${suffix}_local`, {
      delivery: { method: "LOCAL_DELIVERY", city: "MANIZALES" },
      customerCity: "MANIZALES",
      customerDepartment: "Caldas",
    });

    const localRejected = await recordShippingRegistration(prisma, {
      orderId: localOrderId,
      guide: "GUIA-NO",
    });
    assert.equal(localRejected.ok, false);
    assert.equal(localRejected.reason, "guide_not_allowed");
    const localAfter = await prisma.order.findUnique({ where: { id: localOrderId } });
    assert.equal(localAfter?.status, "IN_PREPARATION");
    assert.equal(localAfter?.shippingGuide, null);

    const invalid = await recordShippingRegistration(prisma, { orderId: interOrderId, guide: "" });
    assert.equal(invalid.ok, false);
    assert.equal(invalid.reason, "invalid_guide");

    const recorded = await recordShippingRegistration(prisma, {
      orderId: interOrderId,
      guide: "GUIA-789",
    });
    assert.equal(recorded.ok, true);
    const delivered = await advanceAdminOrderStatus(prisma, {
      orderId: interOrderId,
      nextStatus: "DELIVERED",
      now: new Date("2026-11-26T15:00:00.000Z"),
    });
    assert.equal(delivered.ok, true);

    const rejected = await recordShippingRegistration(prisma, { orderId: interOrderId, guide: "GUIA-789" });
    assert.equal(rejected.ok, false);
    assert.equal(rejected.reason, "cannot_modify");
  } finally {
    const ids = [interOrderId, localOrderId].filter(Boolean);
    await cleanup(prisma, fixture, ids);
    await prisma.$disconnect();
  }
});

test("recordShippingRegistration applies only one concurrent transition", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_race`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    orderId = await createPreparingOrder(prisma, fixture, suffix);
    const results = await Promise.all([
      recordShippingRegistration(prisma, { orderId, guide: "GUIA-A" }),
      recordShippingRegistration(prisma, { orderId, guide: "GUIA-B" }),
    ]);
    assert.equal(results.filter((r) => r.ok).length, 1);
    assert.equal(results.filter((r) => !r.ok).length, 1);
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    assert.ok(order?.shippingGuide === "GUIA-A" || order?.shippingGuide === "GUIA-B");
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});
