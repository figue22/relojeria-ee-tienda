import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { prisma } from "../lib/db.ts";
import { consumeOrderRateLimit, clearOrderRateLimitHits } from "../lib/orders/order-rate-limit.ts";
import { hashRateLimitKey } from "../lib/security/rate-limit.ts";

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

test("order rate limit allows 5 per hour and blocks 6th without extra hit", { skip: !hasDb && "DATABASE_URL no configurada" }, async () => {
  const ip = "203.0.113.27";
  const secret = "test-rate-limit-secret";
  const keyHash = hashRateLimitKey(ip, secret);
  assert.ok(keyHash);
  try {
    await clearOrderRateLimitHits(prisma, keyHash);

    const now = new Date("2026-11-25T12:00:00.000Z");
    for (let i = 0; i < 5; i += 1) {
      const result = await consumeOrderRateLimit(prisma, { ip, now: new Date(now.getTime() + i * 1000), secret, nodeEnv: "production" });
      assert.equal(result.allowed, true);
    }

    const countBefore = await prisma.orderRateLimitHit.count({ where: { keyHash } });
    const blocked = await consumeOrderRateLimit(prisma, { ip, now: new Date(now.getTime() + 6000), secret, nodeEnv: "production" });
    const countAfter = await prisma.orderRateLimitHit.count({ where: { keyHash } });

    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    assert.ok((blocked.retryAfterSeconds ?? 0) > 0);
    assert.equal(countBefore, 5);
    assert.equal(countAfter, 5);
  } finally {
    await clearOrderRateLimitHits(prisma, keyHash);
    await prisma.$disconnect();
  }
});
