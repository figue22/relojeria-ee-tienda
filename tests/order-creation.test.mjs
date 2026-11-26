import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { createOrderFromCart, calculatePaymentExpiresAt } from "../lib/orders/create-order.ts";

if (!process.env.DATABASE_URL && existsSync(".env")) {
  const env = readFileSync(".env", "utf8");
  for (const line of env.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith("\"") && value.endsWith("\"")) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && !process.env[key]) process.env[key] = value;
  }
}

const hasDb = !!process.env.DATABASE_URL;
const PRODUCT_IMAGE_URL = "https://placehold.co/600x600/png?text=Pedido";

function storePickupCheckout(overrides = {}) {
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

async function createFixture(prisma, suffix, colorsSpec) {
  const brand = await prisma.brand.create({ data: { name: `Marca Pedido ${suffix}` } });
  const product = await prisma.product.create({
    data: {
      name: `Producto Pedido ${suffix}`,
      description: "Producto de prueba pedido",
      price: 120000,
      imageUrl: PRODUCT_IMAGE_URL,
      active: true,
      brandId: brand.id,
    },
  });
  const colors = {};
  for (const [key, spec] of Object.entries(colorsSpec)) {
    const color = await prisma.color.create({
      data: { name: spec.name, stock: spec.stock, productId: product.id },
    });
    colors[key] = { id: color.id, stock: spec.stock };
  }
  return { brandId: brand.id, productId: product.id, imageUrl: PRODUCT_IMAGE_URL, colors };
}

async function cleanupFixture(prisma, fixture, orderIds = []) {
  if (orderIds.length > 0) {
    await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  }
  if (fixture?.productId) {
    await prisma.orderItem.deleteMany({ where: { productId: fixture.productId } });
    await prisma.order.deleteMany({
      where: { items: { some: { productId: fixture.productId } } },
    }).catch(() => {});
    await prisma.color.deleteMany({ where: { productId: fixture.productId } });
    await prisma.product.deleteMany({ where: { id: fixture.productId } });
  }
  if (fixture?.brandId) {
    await prisma.brand.deleteMany({ where: { id: fixture.brandId } });
  }
}

test("calculatePaymentExpiresAt adds hours to now", () => {
  const now = new Date("2026-11-21T12:00:00.000Z");
  const expires = calculatePaymentExpiresAt(now, 3);
  assert.equal(expires.toISOString(), "2026-11-21T15:00:00.000Z");
});

test(
  "creates order from DB data with recalculated totals and unit price snapshot",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_ok`;
    let fixture;
    let orderId;
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Negro", stock: 5 } });
      const now = new Date("2026-11-21T12:00:00.000Z");
      const result = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 2 }],
        checkout: storePickupCheckout(),
        now,
        paymentTimeoutHours: 3,
      });
      assert.equal(result.ok, true);
      orderId = result.orderId;
      assert.equal(result.subtotal, 240000);
      assert.equal(result.shippingCost, 0);
      assert.equal(result.total, 240000);
      assert.equal(result.shippingCostConfirmed, true);
      assert.equal(result.paymentExpiresAt.toISOString(), "2026-11-21T15:00:00.000Z");

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      assert.ok(order);
      assert.equal(order.status, "PENDING_PAYMENT");
      assert.equal(Number(order.totalAmount), 240000);
      assert.equal(Number(order.shippingCost), 0);
      assert.equal(order.shippingCostConfirmed, true);
      assert.equal(order.deliveryMethod, "STORE_PICKUP");
      assert.equal(order.customerName, "Ana Pérez");
      assert.equal(order.customerPhone, "3001234567");
      assert.ok(order.dataConsentAcceptedAt instanceof Date);
      assert.equal(order.paymentExpiresAt.toISOString(), "2026-11-21T15:00:00.000Z");
      assert.equal(order.items.length, 1);
      assert.equal(order.items[0].quantity, 2);
      assert.equal(Number(order.items[0].unitPrice), 120000);
      assert.equal(order.items[0].colorId, fixture.colors.a.id);
      assert.equal(order.items[0].productId, fixture.productId);
      assert.equal(order.items[0].imageUrl, PRODUCT_IMAGE_URL);

      const color = await prisma.color.findUnique({ where: { id: fixture.colors.a.id } });
      assert.equal(color?.stock, 3);
    } finally {
      await cleanupFixture(prisma, fixture, orderId ? [orderId] : []);
      await prisma.$disconnect();
    }
  }
);

test(
  "recalculates prices from DB after a product price change",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_price`;
    let fixture;
    let orderId;
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Rojo", stock: 4 } });
      await prisma.product.update({
        where: { id: fixture.productId },
        data: { price: 150000 },
      });
      const result = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 2 }],
        checkout: storePickupCheckout(),
        now: new Date("2026-11-21T12:00:00.000Z"),
      });
      assert.equal(result.ok, true);
      orderId = result.orderId;
      assert.equal(result.subtotal, 300000);
      assert.equal(result.total, 300000);

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      assert.equal(Number(order.items[0].unitPrice), 150000);
      assert.equal(Number(order.totalAmount), 300000);
    } finally {
      await cleanupFixture(prisma, fixture, orderId ? [orderId] : []);
      await prisma.$disconnect();
    }
  }
);

test(
  "rejects checkout without data consent",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_consent`;
    let fixture;
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Verde", stock: 3 } });
      const result = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 1 }],
        checkout: storePickupCheckout({ dataConsentAccepted: false }),
        now: new Date("2026-11-21T12:00:00.000Z"),
      });
      assert.equal(result.ok, false);
      assert.equal(result.reason, "invalid_checkout");
      const orderCount = await prisma.order.count({
        where: { items: { some: { productId: fixture.productId } } },
      });
      assert.equal(orderCount, 0);
    } finally {
      await cleanupFixture(prisma, fixture, []);
      await prisma.$disconnect();
    }
  }
);

test(
  "rejects invalid delivery without creating an order",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_delivery`;
    let fixture;
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Azul", stock: 3 } });
      const result = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 1 }],
        checkout: storePickupCheckout({ delivery: { method: "UNKNOWN" } }),
        now: new Date("2026-11-21T12:00:00.000Z"),
      });
      assert.equal(result.ok, false);
      assert.equal(result.reason, "invalid_delivery");
      const orderCount = await prisma.order.count({
        where: { items: { some: { productId: fixture.productId } } },
      });
      assert.equal(orderCount, 0);
    } finally {
      await cleanupFixture(prisma, fixture, []);
      await prisma.$disconnect();
    }
  }
);

test(
  "applies confirmed Manizales delivery cost and unconfirmed Interrapidisimo quote",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_shipping`;
    let fixture;
    const orderIds = [];
    try {
      fixture = await createFixture(prisma, suffix, {
        a: { name: "Negro", stock: 6 },
        b: { name: "Plata", stock: 6 },
      });
      const now = new Date("2026-11-21T12:00:00.000Z");

      const local = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 2 }],
        checkout: storePickupCheckout({
          delivery: { method: "LOCAL_DELIVERY", city: "MANIZALES" },
          customerAddress: "Calle 1 # 2-3",
          customerCity: "MANIZALES",
          customerDepartment: "CALDAS",
        }),
        now,
      });
      assert.equal(local.ok, true);
      orderIds.push(local.orderId);
      assert.equal(local.subtotal, 240000);
      assert.equal(local.shippingCost, 6000);
      assert.equal(local.shippingCostConfirmed, true);
      assert.equal(local.total, 246000);

      const inter = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.b.id, quantity: 2 }],
        checkout: storePickupCheckout({
          delivery: { method: "INTERRAPIDISIMO" },
          customerAddress: "Carrera 4 # 5-6",
          customerCity: "Bogotá",
          customerDepartment: "BOGOTÁ",
        }),
        now,
      });
      assert.equal(inter.ok, true);
      orderIds.push(inter.orderId);
      assert.equal(inter.shippingCost, 0);
      assert.equal(inter.shippingCostConfirmed, false);
      assert.equal(inter.total, 240000);

      const localOrder = await prisma.order.findUnique({ where: { id: local.orderId } });
      const interOrder = await prisma.order.findUnique({ where: { id: inter.orderId } });
      assert.equal(localOrder.deliveryMethod, "LOCAL_DELIVERY");
      assert.equal(localOrder.customerCity, "MANIZALES");
      assert.equal(interOrder.deliveryMethod, "INTERRAPIDISIMO");
      assert.equal(interOrder.customerCity, "Bogotá");
      assert.equal(interOrder.shippingCostConfirmed, false);
    } finally {
      await cleanupFixture(prisma, fixture, orderIds);
      await prisma.$disconnect();
    }
  }
);

test(
  "rejects insufficient stock without creating order or decrementing",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_ins`;
    let fixture;
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Azul", stock: 1 } });
      const result = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 2 }],
        checkout: storePickupCheckout(),
        now: new Date("2026-11-21T12:00:00.000Z"),
      });
      assert.equal(result.ok, false);
      assert.ok(
        result.reason === "cart_adjustments" || result.reason === "stock_conflict"
      );
      assert.ok(Array.isArray(result.adjustedItems));
      assert.equal(result.adjustedItems.length, 1);
      assert.equal(result.adjustedItems[0].quantity, 1);

      const color = await prisma.color.findUnique({ where: { id: fixture.colors.a.id } });
      assert.equal(color?.stock, 1);
      const orderCount = await prisma.order.count({
        where: { items: { some: { productId: fixture.productId } } },
      });
      assert.equal(orderCount, 0);
    } finally {
      await cleanupFixture(prisma, fixture, []);
      await prisma.$disconnect();
    }
  }
);

test(
  "concurrent last-unit orders: only one succeeds and stock never negative",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_race`;
    let fixture;
    const orderIds = [];
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Dorado", stock: 1 } });
      const now = new Date("2026-11-21T12:00:00.000Z");
      const [r1, r2] = await Promise.all([
        createOrderFromCart(prisma, {
          cartItems: [{ colorId: fixture.colors.a.id, quantity: 1 }],
          checkout: storePickupCheckout({ customerName: "Cliente 1" }),
          now,
        }),
        createOrderFromCart(prisma, {
          cartItems: [{ colorId: fixture.colors.a.id, quantity: 1 }],
          checkout: storePickupCheckout({ customerName: "Cliente 2" }),
          now,
        }),
      ]);
      const results = [r1, r2];
      const successes = results.filter((r) => r.ok);
      const failures = results.filter((r) => !r.ok);
      for (const s of successes) orderIds.push(s.orderId);

      assert.equal(successes.length, 1);
      assert.equal(failures.length, 1);

      const color = await prisma.color.findUnique({ where: { id: fixture.colors.a.id } });
      assert.equal(color?.stock, 0);
      assert.ok((color?.stock ?? -1) >= 0);

      const persisted = await prisma.order.count({ where: { id: { in: orderIds } } });
      assert.equal(persisted, 1);
      const items = await prisma.orderItem.findMany({ where: { orderId: { in: orderIds } } });
      assert.equal(items.length, 1);
      assert.equal(items[0].quantity, 1);
    } finally {
      await cleanupFixture(prisma, fixture, orderIds);
      await prisma.$disconnect();
    }
  }
);

test(
  "multi-item conflict is atomic: failed attempt leaves no partial order or extra decrement",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_atom`;
    let fixture;
    const orderIds = [];
    try {
      fixture = await createFixture(prisma, suffix, {
        a: { name: "Negro", stock: 1 },
        b: { name: "Plata", stock: 1 },
      });
      const now = new Date("2026-11-21T12:00:00.000Z");
      const [r1, r2] = await Promise.all([
        createOrderFromCart(prisma, {
          cartItems: [
            { colorId: fixture.colors.a.id, quantity: 1 },
            { colorId: fixture.colors.b.id, quantity: 1 },
          ],
          checkout: storePickupCheckout({ customerName: "Cliente AB" }),
          now,
        }),
        createOrderFromCart(prisma, {
          cartItems: [{ colorId: fixture.colors.b.id, quantity: 1 }],
          checkout: storePickupCheckout({ customerName: "Cliente B" }),
          now,
        }),
      ]);
      const results = [r1, r2];
      for (const r of results) if (r.ok) orderIds.push(r.orderId);
      assert.equal(orderIds.length, 1, "exactly one order should be persisted");

      const persisted = await prisma.order.count({ where: { id: { in: orderIds } } });
      assert.equal(persisted, 1);

      const stockA = (await prisma.color.findUnique({ where: { id: fixture.colors.a.id } }))?.stock;
      const stockB = (await prisma.color.findUnique({ where: { id: fixture.colors.b.id } }))?.stock;
      assert.ok((stockA ?? -1) >= 0 && (stockB ?? -1) >= 0);

      const success = results.find((r) => r.ok);
      const items = await prisma.orderItem.findMany({ where: { orderId: success.orderId } });
      if (items.length === 2) {
        assert.equal(stockA, 0);
        assert.equal(stockB, 0);
      } else {
        assert.equal(items.length, 1);
        assert.equal(items[0].colorId, fixture.colors.b.id);
        assert.equal(stockA, 1);
        assert.equal(stockB, 0);
      }
    } finally {
      await cleanupFixture(prisma, fixture, orderIds);
      await prisma.$disconnect();
    }
  }
);

test(
  "keeps product image snapshot after product image changes",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_image`;
    let fixture;
    let orderId;
    try {
      fixture = await createFixture(prisma, suffix, { a: { name: "Azul", stock: 4 } });
      const result = await createOrderFromCart(prisma, {
        cartItems: [{ colorId: fixture.colors.a.id, quantity: 1 }],
        checkout: storePickupCheckout(),
        now: new Date("2026-11-21T12:00:00.000Z"),
        paymentTimeoutHours: 3,
      });
      assert.equal(result.ok, true);
      if (!result.ok) return;
      orderId = result.orderId;

      await prisma.product.update({
        where: { id: fixture.productId },
        data: { imageUrl: "https://placehold.co/600x600/png?text=Nueva" },
      });

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      assert.equal(order?.items[0].imageUrl, PRODUCT_IMAGE_URL);
    } finally {
      await cleanupFixture(prisma, fixture, orderId ? [orderId] : []);
      await prisma.$disconnect();
    }
  }
);
