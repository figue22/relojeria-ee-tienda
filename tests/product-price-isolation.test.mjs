import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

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
  "updating a product price does not alter unitPrice of existing order items",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let brandId;
    let productId;
    let colorId;
    let orderId;
    let orderItemId;

    try {
      const brand = await prisma.brand.create({
        data: { name: `Marca Test RF11 ${suffix}` },
      });
      brandId = brand.id;

      const product = await prisma.product.create({
        data: {
          name: `Producto Test RF11 ${suffix}`,
          description: "Producto de prueba para RF-11",
          price: 100000,
          imageUrl: "https://placehold.co/600x600/png?text=RF11",
          active: true,
          brandId: brand.id,
        },
      });
      productId = product.id;

      const color = await prisma.color.create({
        data: { name: "Negro", stock: 5, productId: product.id },
      });
      colorId = color.id;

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
          colorId: color.id,
          productId: product.id,
        },
      });
      orderItemId = orderItem.id;

      await prisma.product.update({
        where: { id: product.id },
        data: { price: 250000 },
      });

      const updatedProduct = await prisma.product.findUnique({
        where: { id: product.id },
        select: { price: true },
      });
      const unchangedItem = await prisma.orderItem.findUnique({
        where: { id: orderItem.id },
        select: { unitPrice: true },
      });

      assert.equal(Number(updatedProduct?.price), 250000);
      assert.ok(unchangedItem);
      assert.equal(Number(unchangedItem.unitPrice), 100000);
    } finally {
      if (orderItemId) {
        await prisma.orderItem.deleteMany({ where: { id: orderItemId } });
      }
      if (orderId) {
        await prisma.order.deleteMany({ where: { id: orderId } });
      }
      if (colorId) {
        await prisma.color.deleteMany({ where: { id: colorId } });
      }
      if (productId) {
        await prisma.product.deleteMany({ where: { id: productId } });
      }
      if (brandId) {
        await prisma.brand.deleteMany({ where: { id: brandId } });
      }
      await prisma.$disconnect();
    }
  },
);
