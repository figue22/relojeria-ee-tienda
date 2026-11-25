import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { decrementColorStock, incrementColorStock } from "../lib/stock.ts";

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

async function createFixture(prisma, suffix, stock) {
  const brand = await prisma.brand.create({
    data: { name: `Marca Stock ${suffix}` },
  });
  const product = await prisma.product.create({
    data: {
      name: `Producto Stock ${suffix}`,
      description: "Producto de prueba stock",
      price: 100000,
      imageUrl: "https://placehold.co/600x600/png?text=Stock",
      active: true,
      brandId: brand.id,
    },
  });
  const color = await prisma.color.create({
    data: { name: "Único", stock, productId: product.id },
  });
  return { brandId: brand.id, productId: product.id, colorId: color.id };
}

async function cleanup(prisma, ids) {
  if (ids?.colorId) await prisma.color.deleteMany({ where: { id: ids.colorId } });
  if (ids?.productId) await prisma.product.deleteMany({ where: { id: ids.productId } });
  if (ids?.brandId) await prisma.brand.deleteMany({ where: { id: ids.brandId } });
}

test(
  "decrementColorStock decrements when stock is sufficient",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_dec`;
    let ids;
    try {
      ids = await createFixture(prisma, suffix, 5);
      const ok = await decrementColorStock(prisma, ids.colorId, 2);
      const color = await prisma.color.findUnique({ where: { id: ids.colorId }, select: { stock: true } });
      assert.equal(ok, true);
      assert.equal(color?.stock, 3);
    } finally {
      await cleanup(prisma, ids);
      await prisma.$disconnect();
    }
  },
);

test(
  "decrementColorStock does not leave stock negative when insufficient",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_ins`;
    let ids;
    try {
      ids = await createFixture(prisma, suffix, 1);
      const ok = await decrementColorStock(prisma, ids.colorId, 2);
      const color = await prisma.color.findUnique({ where: { id: ids.colorId }, select: { stock: true } });
      assert.equal(ok, false);
      assert.equal(color?.stock, 1);
    } finally {
      await cleanup(prisma, ids);
      await prisma.$disconnect();
    }
  },
);

test(
  "incrementColorStock increments stock even if product is inactive",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_inc`;
    let ids;
    try {
      ids = await createFixture(prisma, suffix, 0);
      await prisma.product.update({ where: { id: ids.productId }, data: { active: false } });
      const ok = await incrementColorStock(prisma, ids.colorId, 3);
      const color = await prisma.color.findUnique({ where: { id: ids.colorId }, select: { stock: true } });
      assert.equal(ok, true);
      assert.equal(color?.stock, 3);
    } finally {
      await cleanup(prisma, ids);
      await prisma.$disconnect();
    }
  },
);

test(
  "concurrent decrements never make stock negative and do not oversell",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_con`;
    let ids;
    try {
      ids = await createFixture(prisma, suffix, 1);
      const [r1, r2] = await Promise.all([
        decrementColorStock(prisma, ids.colorId, 1),
        decrementColorStock(prisma, ids.colorId, 1),
      ]);
      const color = await prisma.color.findUnique({ where: { id: ids.colorId }, select: { stock: true } });
      const successes = [r1, r2].filter(Boolean).length;
      assert.equal(successes, 1);
      assert.equal(color?.stock, 0);
      assert.ok((color?.stock ?? -1) >= 0);
    } finally {
      await cleanup(prisma, ids);
      await prisma.$disconnect();
    }
  },
);

test(
  "stock operations reject zero, negative and fractional amounts",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_invalid`;
    let ids;
    try {
      ids = await createFixture(prisma, suffix, 5);
      for (const amount of [0, -1, 1.5]) {
        await assert.rejects(
          decrementColorStock(prisma, ids.colorId, amount),
          /INVALID_STOCK_AMOUNT/
        );
        await assert.rejects(
          incrementColorStock(prisma, ids.colorId, amount),
          /INVALID_STOCK_AMOUNT/
        );
      }
      const color = await prisma.color.findUnique({
        where: { id: ids.colorId },
        select: { stock: true },
      });
      assert.equal(color?.stock, 5);
    } finally {
      await cleanup(prisma, ids);
      await prisma.$disconnect();
    }
  },
);
