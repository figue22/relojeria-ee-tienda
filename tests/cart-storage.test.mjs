import test from "node:test";
import assert from "node:assert/strict";
import {
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  CART_TTL_MS,
  isCartExpired,
  parseStoredCart,
  serializeCart,
} from "../lib/cart-storage.ts";

test("cart storage constants are defined for versioned 7-day persistence", () => {
  assert.equal(CART_STORAGE_KEY, "relojeria-ee-cart");
  assert.equal(CART_STORAGE_VERSION, 1);
  assert.equal(CART_TTL_MS, 7 * 24 * 60 * 60 * 1000);
});

test("serializeCart stores only colorId and quantity with version and updatedAt", () => {
  const now = 1_700_000_000_000;
  const raw = serializeCart(
    [
      { colorId: "c1", quantity: 2 },
      { colorId: "c2", quantity: 1 },
    ],
    now
  );
  const parsed = JSON.parse(raw);
  assert.deepEqual(parsed, {
    version: 1,
    updatedAt: now,
    items: [
      { colorId: "c1", quantity: 2 },
      { colorId: "c2", quantity: 1 },
    ],
  });
  assert.deepEqual(Object.keys(parsed).sort(), ["items", "updatedAt", "version"]);
  assert.deepEqual(Object.keys(parsed.items[0]).sort(), ["colorId", "quantity"]);
});

test("parseStoredCart restores a valid cart within 7 days", () => {
  const now = 1_700_000_000_000;
  const raw = serializeCart([{ colorId: "c1", quantity: 3 }], now - 1000);
  const result = parseStoredCart(raw, now);
  assert.deepEqual(result, { status: "ok", items: [{ colorId: "c1", quantity: 3 }] });
});

test("parseStoredCart restores a cart exactly at 7-day boundary", () => {
  const now = 1_700_000_000_000;
  const raw = serializeCart([{ colorId: "c1", quantity: 1 }], now - CART_TTL_MS);
  assert.equal(isCartExpired(now - CART_TTL_MS, now), false);
  const result = parseStoredCart(raw, now);
  assert.deepEqual(result, { status: "ok", items: [{ colorId: "c1", quantity: 1 }] });
});

test("parseStoredCart discards cart older than 7 days as expired", () => {
  const now = 1_700_000_000_000;
  const raw = serializeCart([{ colorId: "c1", quantity: 1 }], now - CART_TTL_MS - 1);
  assert.equal(isCartExpired(now - CART_TTL_MS - 1, now), true);
  const result = parseStoredCart(raw, now);
  assert.deepEqual(result, { status: "empty", reason: "expired" });
});

test("parseStoredCart treats missing data as empty without throwing", () => {
  const now = 1_700_000_000_000;
  assert.deepEqual(parseStoredCart(null, now), { status: "empty", reason: "missing" });
  assert.deepEqual(parseStoredCart("", now), { status: "empty", reason: "missing" });
});

test("parseStoredCart treats damaged or unreadable data as invalid without throwing", () => {
  const now = 1_700_000_000_000;
  const invalidCases = [
    "not-json",
    "{",
    "[]",
    "{}",
    JSON.stringify({ version: 1, updatedAt: now }),
    JSON.stringify({ version: 1, items: [] }),
    JSON.stringify({ version: 1, updatedAt: now, items: "x" }),
    JSON.stringify({ version: 1, updatedAt: "now", items: [] }),
    JSON.stringify({ version: 1, updatedAt: now, items: [{ colorId: "", quantity: 1 }] }),
    JSON.stringify({ version: 1, updatedAt: now, items: [{ colorId: "c1", quantity: 0 }] }),
    JSON.stringify({ version: 1, updatedAt: now, items: [{ colorId: "c1", quantity: -1 }] }),
    JSON.stringify({ version: 1, updatedAt: now, items: [{ colorId: "c1", quantity: 1.5 }] }),
    JSON.stringify({ version: 1, updatedAt: now, items: [{ colorId: 1, quantity: 1 }] }),
    JSON.stringify({ version: 1, updatedAt: now, items: [null] }),
  ];

  for (const raw of invalidCases) {
    assert.doesNotThrow(() => parseStoredCart(raw, now));
    assert.deepEqual(parseStoredCart(raw, now), { status: "empty", reason: "invalid" });
  }
});

test("parseStoredCart treats previous or incompatible version as empty", () => {
  const now = 1_700_000_000_000;
  const oldVersion = JSON.stringify({
    version: 0,
    updatedAt: now,
    items: [{ colorId: "c1", quantity: 2 }],
  });
  const futureVersion = JSON.stringify({
    version: 2,
    updatedAt: now,
    items: [{ colorId: "c1", quantity: 2 }],
  });

  assert.deepEqual(parseStoredCart(oldVersion, now), {
    status: "empty",
    reason: "incompatible",
  });
  assert.deepEqual(parseStoredCart(futureVersion, now), {
    status: "empty",
    reason: "incompatible",
  });
});
