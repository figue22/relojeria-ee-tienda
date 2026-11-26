import test from "node:test";
import assert from "node:assert/strict";
import {
  validateProductImage,
  MAX_PRODUCT_IMAGE_BYTES,
  ALLOWED_PRODUCT_IMAGE_TYPES,
} from "../lib/admin/product-image.ts";

const validMeta = (overrides = {}) => ({
  type: "image/jpeg",
  size: 1024,
  name: "foto.jpg",
  ...overrides,
});

test("accepts valid JPG, PNG and WebP within size limit", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    const r = validateProductImage(validMeta({ type }), { required: true });
    assert.equal(r.ok, true, type);
  }
  const r = validateProductImage(
    validMeta({ size: MAX_PRODUCT_IMAGE_BYTES }),
    { required: true },
  );
  assert.equal(r.ok, true);
  assert.ok(MAX_PRODUCT_IMAGE_BYTES === 4 * 1024 * 1024);
  assert.deepEqual([...ALLOWED_PRODUCT_IMAGE_TYPES].sort(), [
    "image/jpeg",
    "image/png",
    "image/webp",
  ]);
});

test("rejects when image is required but missing", () => {
  for (const file of [null, undefined]) {
    const r = validateProductImage(file, { required: true });
    assert.equal(r.ok, false);
    assert.ok(r.error && r.error.length > 0);
  }
});

test("allows missing or empty image when not required (edit keeps previous)", () => {
  for (const file of [null, undefined, { name: "", type: "", size: 0 }]) {
    const r = validateProductImage(file, { required: false });
    assert.equal(r.ok, true, JSON.stringify(file));
  }
});

test("rejects non-allowed image types", () => {
  for (const type of ["image/gif", "image/svg+xml", "application/pdf", "text/plain"]) {
    const r = validateProductImage(validMeta({ type }), { required: true });
    assert.equal(r.ok, false, type);
    assert.match(r.error, /jpg|png|webp|formato/i);
  }
});

test("rejects images larger than 4 MB", () => {
  const r = validateProductImage(
    validMeta({ size: MAX_PRODUCT_IMAGE_BYTES + 1 }),
    { required: true },
  );
  assert.equal(r.ok, false);
  assert.match(r.error, /4\s*mb|tama/i);
});
