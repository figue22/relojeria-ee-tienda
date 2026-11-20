import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { updateProductWithColors, ColorInOrdersError } from "../lib/admin/products.ts";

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

test(
  "removing a color that is referenced by an order item is rejected and color remains",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let brandId, productId, colorAId, colorBId, orderId, orderItemId;
    try {
      const brand = await prisma.brand.create({
        data: { name: `Marca ColorPed ${suffix}` },
      });
      brandId = brand.id;

      const product = await prisma.product.create({
        data: {
          name: `Producto ColorPed ${suffix}`,
          description: "Prueba color con pedidos",
          price: 100000,
          imageUrl: "https://placehold.co/600x600/png?text=ColorPed",
          active: true,
          brandId: brand.id,
          colors: {
            create: [
              { name: "Negro", stock: 2 },
              { name: "Azul", stock: 3 },
            ],
          },
        },
        include: { colors: true },
      });
      productId = product.id;
      colorAId = product.colors.find((c) => c.name === "Negro").id;
      colorBId = product.colors.find((c) => c.name === "Azul").id;

      const order = await prisma.order.create({
        data: {
          status: "PENDING_PAYMENT",
          customerName: "Cliente Prueba",
          customerPhone: "3000000000",
          customerAddress: "Dirección de prueba",
          deliveryMethod: "STORE_PICKUP",
          totalAmount: 100000,
        },
      });
      orderId = order.id;

      const orderItem = await prisma.orderItem.create({
        data: {
          quantity: 1,
          unitPrice: 100000,
          orderId: order.id,
          colorId: colorAId,
          productId: product.id,
        },
      });
      orderItemId = orderItem.id;

      await assert.rejects(
        () =>
          updateProductWithColors(productId, {
            name: product.name,
            description: "Prueba color con pedidos",
            price: 100000,
            brandId,
            active: true,
            colors: [{ id: colorBId, name: "Azul", stock: 3 }],
          }),
        (err) =>
          err instanceof ColorInOrdersError ||
          err?.name === "ColorInOrdersError" ||
          /pedidos asociados/i.test(err?.message || "")
      );

      const stillThere = await prisma.color.findUnique({ where: { id: colorAId } });
      assert.ok(stillThere, "el color con pedidos debe seguir existiendo");

      const stillBlack = await prisma.color.findUnique({ where: { id: colorAId }, select: { stock: true } });
      // original stock remains (update was rejected entirely)
      assert.equal(stillBlack?.stock, 2);
    } finally {
      if (orderItemId) await prisma.orderItem.deleteMany({ where: { id: orderItemId } });
      if (orderId) await prisma.order.deleteMany({ where: { id: orderId } });
      if (colorAId || colorBId) {
        await prisma.color.deleteMany({ where: { productId } });
      }
      if (productId) await prisma.product.deleteMany({ where: { id: productId } });
      if (brandId) await prisma.brand.deleteMany({ where: { id: brandId } });
      await prisma.$disconnect();
    }
  },
);
