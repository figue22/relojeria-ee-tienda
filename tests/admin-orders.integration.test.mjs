import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { createOrderFromCart } from "../lib/orders/create-order.ts";
import { markOrderAsPaid, cancelAdminOrder, advanceAdminOrderStatus, getAdminOrderDetail } from "../lib/admin/orders.ts";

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
    customerEmail: null,
    observations: null,
    dataConsentAccepted: true,
    delivery: { method: "STORE_PICKUP" },
    customerAddress: null,
    customerCity: null,
    customerDepartment: null,
    ...overrides,
  };
}

async function createFixture(prisma, suffix) {
  const brand = await prisma.brand.create({ data: { name: `Marca Admin Pedido ${suffix}` } });
  const product = await prisma.product.create({
    data: {
      name: `Producto Admin Pedido ${suffix}`,
      description: "desc",
      price: 100000,
      imageUrl: "https://placehold.co/600x600/png?text=AdminPedido",
      active: true,
      brandId: brand.id,
    },
  });
  const color = await prisma.color.create({ data: { name: "Negro", stock: 5, productId: product.id } });
  return { brandId: brand.id, productId: product.id, colorId: color.id };
}

async function createMultiColorFixture(prisma, suffix) {
  const brand = await prisma.brand.create({ data: { name: `Marca Multi ${suffix}` } });
  const product = await prisma.product.create({
    data: {
      name: `Producto Multi ${suffix}`,
      description: "desc",
      price: 100000,
      imageUrl: "https://placehold.co/600x600/png?text=Multi",
      active: true,
      brandId: brand.id,
    },
  });
  const a = await prisma.color.create({ data: { name: "Negro", stock: 5, productId: product.id } });
  const b = await prisma.color.create({ data: { name: "Plata", stock: 5, productId: product.id } });
  return { brandId: brand.id, productId: product.id, colors: { a: a.id, b: b.id } };
}

async function cleanup(prisma, fixture, orderIds = []) {
  if (orderIds.length > 0) {
    await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  }
  if (fixture?.productId) {
    await prisma.orderItem.deleteMany({ where: { productId: fixture.productId } });
    await prisma.color.deleteMany({ where: { productId: fixture.productId } });
    await prisma.product.deleteMany({ where: { id: fixture.productId } });
  }
  if (fixture?.brandId) await prisma.brand.deleteMany({ where: { id: fixture.brandId } });
}

test("mark paid confirms shipping cost and recalculates total", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_ship`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    const created = await createOrderFromCart(prisma, {
      cartItems: [{ colorId: fixture.colorId, quantity: 2 }],
      checkout: checkout({ delivery: { method: "INTERRAPIDISIMO" }, customerCity: "Bogotá", customerDepartment: "Cundinamarca", customerAddress: "Calle 1" }),
      now: new Date("2026-11-23T12:00:00.000Z"),
    });
    assert.equal(created.ok, true);
    orderId = created.orderId;
    const admin = await prisma.admin.findFirst({ select: { id: true } });
    const adminId = admin?.id ?? (await prisma.admin.create({ data: { email: `admin_${suffix}@test.local`, passwordHash: "x" }, select: { id: true } })).id;
    const result = await markOrderAsPaid(prisma, { orderId, adminId, shippingCostInput: "15000", now: new Date("2026-11-23T13:00:00.000Z") });
    assert.equal(result.ok, true);
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    assert.equal(order?.status, "PAID");
    assert.equal(order?.shippingCostConfirmed, true);
    assert.equal(Number(order?.shippingCost), 15000);
    assert.equal(Number(order?.totalAmount), 215000);
    assert.equal(order?.paidByAdminId, adminId);
    assert.ok(order?.paidAt);
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});

test("canceled order cannot be marked as paid and cancel restocks", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_cancel`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    const created = await createOrderFromCart(prisma, {
      cartItems: [{ colorId: fixture.colorId, quantity: 2 }],
      checkout: checkout(),
      now: new Date("2026-11-23T12:00:00.000Z"),
    });
    assert.equal(created.ok, true);
    orderId = created.orderId;
    const cancel = await cancelAdminOrder(prisma, { orderId, now: new Date("2026-11-23T12:30:00.000Z") });
    assert.equal(cancel.ok, true);
    const color = await prisma.color.findUnique({ where: { id: fixture.colorId } });
    assert.equal(color?.stock, 5);
    const paid = await markOrderAsPaid(prisma, { orderId, adminId: "admin_x", now: new Date("2026-11-23T12:40:00.000Z") });
    assert.equal(paid.ok, false);
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});

test("advance status rejects invalid transition", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_inv`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    const created = await createOrderFromCart(prisma, {
      cartItems: [{ colorId: fixture.colorId, quantity: 1 }],
      checkout: checkout(),
      now: new Date("2026-11-23T12:00:00.000Z"),
    });
    assert.equal(created.ok, true);
    orderId = created.orderId;
    const result = await advanceAdminOrderStatus(prisma, { orderId, nextStatus: "SHIPPED", now: new Date("2026-11-23T13:00:00.000Z") });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "invalid_transition");
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});

test("Interrapidisimo cannot advance to shipped without guide", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_guide`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    const created = await createOrderFromCart(prisma, {
      cartItems: [{ colorId: fixture.colorId, quantity: 1 }],
      checkout: checkout({ delivery: { method: "INTERRAPIDISIMO" }, customerCity: "Bogotá", customerDepartment: "Cundinamarca", customerAddress: "Calle 1" }),
      now: new Date("2026-11-23T12:00:00.000Z"),
    });
    assert.equal(created.ok, true);
    orderId = created.orderId;
    await prisma.order.update({ where: { id: orderId }, data: { status: "IN_PREPARATION" } });
    const result = await advanceAdminOrderStatus(prisma, { orderId, nextStatus: "SHIPPED", now: new Date("2026-11-23T13:00:00.000Z") });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "invalid_guide");
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
    assert.equal(order?.status, "IN_PREPARATION");
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});

test("canceling an order restocks every color/variant", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_multi`;
  let fixture; let orderId;
  try {
    fixture = await createMultiColorFixture(prisma, suffix);
    const created = await createOrderFromCart(prisma, {
      cartItems: [
        { colorId: fixture.colors.a, quantity: 2 },
        { colorId: fixture.colors.b, quantity: 1 },
      ],
      checkout: checkout(),
      now: new Date("2026-11-23T12:00:00.000Z"),
    });
    assert.equal(created.ok, true);
    orderId = created.orderId;

    const beforeCancel = await prisma.color.findMany({
      where: { id: { in: [fixture.colors.a, fixture.colors.b] } },
      select: { id: true, stock: true },
    });
    assert.deepEqual(
      beforeCancel.map((c) => c.stock).sort((x, y) => x - y),
      [3, 4]
    );

    const cancel = await cancelAdminOrder(prisma, { orderId, now: new Date("2026-11-23T12:30:00.000Z") });
    assert.equal(cancel.ok, true);

    const afterCancel = await prisma.color.findMany({
      where: { id: { in: [fixture.colors.a, fixture.colors.b] } },
      select: { id: true, stock: true },
    });
    assert.deepEqual(
      afterCancel.map((c) => c.stock).sort((x, y) => x - y),
      [5, 5]
    );
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});

test("admin order detail exposes image snapshot and fallback", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_detail`;
  let fixture; let orderId;
  try {
    fixture = await createFixture(prisma, suffix);
    const originalImage = "https://placehold.co/600x600/png?text=AdminPedido";
    const created = await createOrderFromCart(prisma, {
      cartItems: [{ colorId: fixture.colorId, quantity: 1 }],
      checkout: checkout(),
      now: new Date("2026-11-23T12:00:00.000Z"),
    });
    assert.equal(created.ok, true);
    orderId = created.orderId;

    const withSnapshot = await getAdminOrderDetail(prisma, orderId);
    assert.equal(withSnapshot?.items[0].imageUrl, originalImage);

    await prisma.product.update({
      where: { id: fixture.productId },
      data: { imageUrl: "https://placehold.co/600x600/png?text=Nueva" },
    });
    await prisma.orderItem.updateMany({
      where: { orderId },
      data: { imageUrl: null },
    });

    const withFallback = await getAdminOrderDetail(prisma, orderId);
    assert.equal(withFallback?.items[0].imageUrl, "https://placehold.co/600x600/png?text=Nueva");
  } finally {
    await cleanup(prisma, fixture, orderId ? [orderId] : []);
    await prisma.$disconnect();
  }
});
