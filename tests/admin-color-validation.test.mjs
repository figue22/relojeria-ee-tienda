import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeColorName,
  validateColorEntries,
  computeTotalStock,
} from "../lib/admin/color-validation.ts";

test("normalizeColorName trims whitespace", () => {
  assert.equal(normalizeColorName("  Negro  "), "Negro");
  assert.equal(normalizeColorName("Único"), "Único");
});

test("validateColorEntries accepts valid colors and normalizes names", () => {
  const result = validateColorEntries(
    [
      { name: "  Negro ", stock: 5 },
      { name: "Dorado", stock: "0" },
      { id: "c1", name: "Plateado", stock: 3 },
    ],
    { requireAtLeastOne: true }
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.data, [
      { name: "Negro", stock: 5 },
      { name: "Dorado", stock: 0 },
      { id: "c1", name: "Plateado", stock: 3 },
    ]);
  }
});

test("validateColorEntries requires at least one color when active", () => {
  const result = validateColorEntries([], { requireAtLeastOne: true });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.errors.form, "Debes agregar al menos un color.");
  }
});

test("validateColorEntries allows empty list when not required", () => {
  const result = validateColorEntries([], { requireAtLeastOne: false });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.data, []);
  }
});

test("validateColorEntries rejects empty names and invalid stock", () => {
  const result = validateColorEntries(
    [
      { name: "   ", stock: 1 },
      { name: "Azul", stock: -1 },
      { name: "Rojo", stock: 1.5 },
      { name: "Verde", stock: "abc" },
    ],
    { requireAtLeastOne: true }
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.errors.items?.[0]?.name, "El nombre del color es obligatorio.");
    assert.equal(result.errors.items?.[1]?.stock, "El stock debe ser un número entero mayor o igual a 0.");
    assert.equal(result.errors.items?.[2]?.stock, "El stock debe ser un número entero mayor o igual a 0.");
    assert.equal(result.errors.items?.[3]?.stock, "El stock debe ser un número entero mayor o igual a 0.");
  }
});

test("validateColorEntries rejects duplicated color names within product", () => {
  const result = validateColorEntries(
    [
      { name: "Negro", stock: 1 },
      { name: "negro ", stock: 2 },
      { name: "Azul", stock: 0 },
    ],
    { requireAtLeastOne: true }
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.errors.items?.[0]?.name, "El nombre del color está repetido en este producto.");
    assert.equal(result.errors.items?.[1]?.name, "El nombre del color está repetido en este producto.");
    assert.equal(result.errors.items?.[2]?.name, undefined);
  }
});

test("computeTotalStock sums stock of colors", () => {
  assert.equal(computeTotalStock([{ stock: 2 }, { stock: 0 }, { stock: 5 }]), 7);
  assert.equal(computeTotalStock([]), 0);
});
