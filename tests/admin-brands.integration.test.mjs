import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import {
  createAdminBrand,
  renameAdminBrand,
  deleteAdminBrand,
  BRAND_DELETE_BLOCKED_MESSAGE,
} from "../lib/admin/brands.ts";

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

async function cleanup(prisma, ids) {
  await prisma.product.deleteMany({ where: { brandId: { in: ids.brandIds } } }).catch(() => {});
  await prisma.brand.deleteMany({ where: { id: { in: ids.brandIds } } }).catch(() => {});
}

test("brand domain rejects duplicate with different accent/case and handles rename/delete rules", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const ids = { brandIds: [] };
  try {
    const created = await createAdminBrand(prisma, `Marca${suffix}`);
    assert.equal(created.ok, true);
    ids.brandIds.push(created.brand.id);

    const dup = await createAdminBrand(prisma, `márca${suffix}`);
    assert.equal(dup.ok, false);

    const renamed = await renameAdminBrand(prisma, { id: created.brand.id, name: `Marca Renombrada ${suffix}` });
    assert.equal(renamed.ok, true);
    assert.equal(renamed.brand.name, `Marca Renombrada ${suffix}`);

    const brandWithActive = await prisma.brand.create({ data: { name: `Activa ${suffix}` } });
    ids.brandIds.push(brandWithActive.id);
    await prisma.product.create({ data: { name: `P1 ${suffix}`, price: 1000, imageUrl: "https://placehold.co/1", active: true, brandId: brandWithActive.id } });

    const brandWithInactive = await prisma.brand.create({ data: { name: `Inactiva ${suffix}` } });
    ids.brandIds.push(brandWithInactive.id);
    await prisma.product.create({ data: { name: `P2 ${suffix}`, price: 1000, imageUrl: "https://placehold.co/1", active: false, brandId: brandWithInactive.id } });

    const blockedActive = await deleteAdminBrand(prisma, brandWithActive.id);
    assert.equal(blockedActive.ok, false);
    assert.equal(blockedActive.error, BRAND_DELETE_BLOCKED_MESSAGE);

    const blockedInactive = await deleteAdminBrand(prisma, brandWithInactive.id);
    assert.equal(blockedInactive.ok, false);
    assert.equal(blockedInactive.error, BRAND_DELETE_BLOCKED_MESSAGE);

    const deletable = await prisma.brand.create({ data: { name: `Borrar ${suffix}` } });
    ids.brandIds.push(deletable.id);
    const deleted = await deleteAdminBrand(prisma, deletable.id);
    assert.equal(deleted.ok, true);
  } finally {
    await cleanup(prisma, ids);
    await prisma.$disconnect();
  }
});
