import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import {
  SITE_IMAGE_KEYS,
  getDefaultSiteImage,
  isAllowedSiteImageKey,
  resolveSiteImage,
  validateSiteImageFile,
} from "../lib/site-images.ts";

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

test("exactly three stable site image keys expose default values", () => {
  assert.deepEqual([...SITE_IMAGE_KEYS], ["catalogHero", "footerFeature", "aboutHero"]);
  for (const key of SITE_IMAGE_KEYS) {
    const image = getDefaultSiteImage(key);
    assert.equal(image.key, key);
    assert.ok(image.label.length > 0);
    assert.match(image.src, /^\/images\//);
  }
});

test("isAllowedSiteImageKey rejects invalid key", () => {
  assert.equal(isAllowedSiteImageKey("catalogHero"), true);
  assert.equal(isAllowedSiteImageKey("banner"), false);
  assert.equal(isAllowedSiteImageKey(undefined), false);
  assert.equal(isAllowedSiteImageKey(""), false);
});

test("validateSiteImageFile rejects invalid type", () => {
  const result = validateSiteImageFile({
    name: "banner.gif",
    type: "image/gif",
    size: 1024,
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /formato/i);
});

test("validateSiteImageFile rejects oversized file", () => {
  const result = validateSiteImageFile({
    name: "hero.png",
    type: "image/png",
    size: 4 * 1024 * 1024 + 1,
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /tamaño/i);
});

test("resolveSiteImage keeps current image and fills missing alt", () => {
  const resolved = resolveSiteImage("aboutHero", {
    src: "https://res.cloudinary.com/demo/image/upload/site/about.jpg",
  });
  assert.equal(resolved.src, "https://res.cloudinary.com/demo/image/upload/site/about.jpg");
  assert.equal(resolved.alt, getDefaultSiteImage("aboutHero").alt);
  assert.equal(resolveSiteImage("catalogHero", null).src, getDefaultSiteImage("catalogHero").src);
});

test("SiteImage schema and migration define one row per stable key", () => {
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  const model = schema.match(/model SiteImage \{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.match(model, /key\s+String\s+@id/);
  assert.match(model, /imageUrl\s+String/);
  assert.match(model, /alt\s+String/);

  const migrationsRoot = "prisma/migrations";
  const migrationSql = readdirSync(migrationsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${migrationsRoot}/${entry.name}/migration.sql`)
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  assert.match(migrationSql, /CREATE\s+TABLE\s+"SiteImage"/i);
  assert.match(migrationSql, /"key"\s+TEXT\s+NOT\s+NULL/i);
});

test(
  "SiteImage table exists in the configured database",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    try {
      const columns = await prisma.$queryRaw`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'SiteImage'
      `;
      assert.deepEqual(columns.map((column) => column.column_name).sort(), [
        "alt",
        "createdAt",
        "imageUrl",
        "key",
        "updatedAt",
      ]);
    } finally {
      await prisma.$disconnect();
    }
  },
);
