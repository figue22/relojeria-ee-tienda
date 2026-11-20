import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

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

if (!hasDb) {
  test(
    "catalog lists only active products and marks all-zero-stock products as out of stock",
    { skip: "DATABASE_URL no configurada" },
    () => {},
  );
} else {
  const { prisma } = await import("../lib/db.ts");
  const { getActiveProductsPage } = await import("../lib/products.ts");

  test(
    "catalog lists only active products and marks all-zero-stock products as out of stock",
    async (t) => {
      let brandId = "";
      let activeOutId = "";
      let activeInId = "";
      let inactiveId = "";

      try {
        const brand = await prisma.brand.create({
          data: { name: `T7 Brand ${Date.now()}` },
          select: { id: true },
        });
        brandId = brand.id;

        const activeOut = await prisma.product.create({
          data: {
            name: "T7 Active Out",
            description: "d",
            price: 1000,
            imageUrl: "https://example.com/a.png",
            brandId,
            active: true,
            colors: {
              create: [
                { name: "Negro", stock: 0 },
                { name: "Rojo", stock: 0 },
              ],
            },
          },
          select: { id: true },
        });
        activeOutId = activeOut.id;

        const activeIn = await prisma.product.create({
          data: {
            name: "T7 Active In",
            description: "d",
            price: 1000,
            imageUrl: "https://example.com/b.png",
            brandId,
            active: true,
            colors: {
              create: [
                { name: "Azul", stock: 0 },
                { name: "Verde", stock: 2 },
              ],
            },
          },
          select: { id: true },
        });
        activeInId = activeIn.id;

        const inactive = await prisma.product.create({
          data: {
            name: "T7 Inactive",
            description: "d",
            price: 1000,
            imageUrl: "https://example.com/c.png",
            brandId,
            active: false,
            colors: { create: [{ name: "Único", stock: 5 }] },
          },
          select: { id: true },
        });
        inactiveId = inactive.id;

        const page = await getActiveProductsPage({ skip: 0, take: 200 });
        const ids = page.items.map((p) => p.id);

        assert.ok(!ids.includes(inactiveId), "inactive product must not appear in catalog");
        assert.ok(ids.includes(activeOutId), "active product must appear in catalog");
        assert.ok(ids.includes(activeInId), "active product must appear in catalog");

        const out = page.items.find((p) => p.id === activeOutId);
        const inStock = page.items.find((p) => p.id === activeInId);
        assert.equal(out?.isOutOfStock, true);
        assert.equal(inStock?.isOutOfStock, false);
      } catch (error) {
        const code = error && typeof error === "object" ? error.code : undefined;
        if (code === "P1001" || code === "P1017") {
          t.skip("Database not reachable for integration test");
          return;
        }
        throw error;
      } finally {
        const productIds = [activeOutId, activeInId, inactiveId].filter(Boolean);
        if (productIds.length > 0) {
          await prisma.color.deleteMany({ where: { productId: { in: productIds } } });
          await prisma.product.deleteMany({ where: { id: { in: productIds } } });
        }
        if (brandId) {
          await prisma.brand.deleteMany({ where: { id: brandId } });
        }
      }
    },
  );
}
