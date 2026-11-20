import test from "node:test";
import assert from "node:assert/strict";
import { validateProductInput } from "../lib/admin/product-validation.ts";

test("validateProductInput accepts valid data and normalizes values", () => {
  const result = validateProductInput({
    name: "  Reloj Clásico  ",
    description: "  Descripción del producto  ",
    price: "189900",
    brandId: "  brand_123  ",
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data, {
    name: "Reloj Clásico",
    description: "Descripción del producto",
    price: 189900,
    brandId: "brand_123",
  });
});

test("validateProductInput accepts integer number price", () => {
  const result = validateProductInput({
    name: "Reloj",
    description: "Desc",
    price: 250000,
    brandId: "b1",
  });
  assert.equal(result.ok, true);
  assert.equal(result.data.price, 250000);
});

test("validateProductInput rejects missing required fields with clear errors", () => {
  const result = validateProductInput({});
  assert.equal(result.ok, false);
  assert.equal(typeof result.errors.name, "string");
  assert.equal(typeof result.errors.description, "string");
  assert.equal(typeof result.errors.price, "string");
  assert.equal(typeof result.errors.brandId, "string");
  assert.ok(result.errors.name.length > 0);
  assert.ok(result.errors.description.length > 0);
  assert.ok(result.errors.price.length > 0);
  assert.ok(result.errors.brandId.length > 0);
});

test("validateProductInput rejects empty strings after trim", () => {
  const result = validateProductInput({
    name: "   ",
    description: " ",
    price: "1000",
    brandId: "  ",
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.description);
  assert.ok(result.errors.brandId);
});

test("validateProductInput rejects price zero, negative, non-integer and non-numeric", () => {
  const invalidPrices = [0, -1, -100, 10.5, "0", "-5", "10.5", "abc", "", null];
  for (const price of invalidPrices) {
    const result = validateProductInput({
      name: "Reloj",
      description: "Desc",
      price,
      brandId: "b1",
    });
    assert.equal(result.ok, false, `price ${String(price)} should be invalid`);
    assert.ok(result.errors.price, `price ${String(price)} should have error`);
  }
});
