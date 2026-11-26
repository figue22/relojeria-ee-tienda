import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (key && !process.env[key]) process.env[key] = value;
  }
}

const hasDb = !!process.env.DATABASE_URL;

test("OrderItem schema and migration add optional imageUrl", () => {
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  const orderItem = schema.match(/model OrderItem \{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.match(orderItem, /imageUrl\s+String\?/);

  const migrationsRoot = "prisma/migrations";
  const migrationSql = readdirSync(migrationsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${migrationsRoot}/${entry.name}/migration.sql`)
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  assert.match(
    migrationSql,
    /ALTER\s+TABLE\s+"OrderItem"\s+ADD\s+COLUMN\s+"imageUrl"\s+TEXT/i,
  );
});

test(
  "OrderItem.imageUrl exists in the configured database",
  { skip: !hasDb && "DATABASE_URL no configurada" },
  async () => {
    const prisma = new PrismaClient();
    try {
      const columns = await prisma.$queryRaw`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_name = 'OrderItem' AND column_name = 'imageUrl'
      `;
      assert.equal(columns.length, 1);
    } finally {
      await prisma.$disconnect();
    }
  },
);
