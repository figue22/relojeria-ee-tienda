import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeBrandName,
  brandNameKey,
  validateBrandName,
  canDeleteBrand,
  BRAND_DELETE_BLOCKED_MESSAGE,
} from "../lib/admin/brands.ts";

test("normalizeBrandName trims and collapses spaces", () => {
  assert.equal(normalizeBrandName("  Casio   G-Shock  "), "Casio G-Shock");
  assert.equal(normalizeBrandName("   "), "");
});

test("brandNameKey ignores case and diacritics", () => {
  assert.equal(brandNameKey("Márca"), brandNameKey("marca"));
  assert.equal(brandNameKey("  RÓLEX "), brandNameKey("Rolex"));
});

test("validateBrandName rejects empty, long and duplicate names", () => {
  const existing = [{ id: "1", name: "Casio" }, { id: "2", name: "Rolex" }];
  assert.equal(validateBrandName("", existing).ok, false);
  assert.equal(validateBrandName("   ", existing).ok, false);
  assert.equal(validateBrandName("a".repeat(41), existing).ok, false);
  const dup = validateBrandName("  cásio ", existing);
  assert.equal(dup.ok, false);
  assert.match(dup.error, /Ya existe una marca/);
});

test("validateBrandName allows same brand rename and valid new name", () => {
  const existing = [{ id: "1", name: "Casio" }, { id: "2", name: "Rolex" }];
  const same = validateBrandName("  CASIO ", existing, "1");
  assert.equal(same.ok, true);
  assert.equal(same.data.name, "CASIO");
  const ok = validateBrandName("Seiko", existing, "1");
  assert.equal(ok.ok, true);
  assert.equal(ok.data.name, "Seiko");
});

test("canDeleteBrand only allows brands without products", () => {
  assert.equal(canDeleteBrand(0), true);
  assert.equal(canDeleteBrand(1), false);
  assert.equal(BRAND_DELETE_BLOCKED_MESSAGE, "Mueve sus productos a otra marca antes de eliminarla");
});
