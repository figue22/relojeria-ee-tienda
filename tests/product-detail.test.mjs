import test from "node:test";
import assert from "node:assert/strict";
import {
  PRODUCT_WARRANTY_TEXT,
  isColorAvailable,
  getDefaultSelectedColorId,
  isAllOutOfStock,
  resolvePublicProductVisibility,
} from "../lib/product-detail.ts";

test("PRODUCT_WARRANTY_TEXT contiene el texto literal de garantía (P11)", () => {
  assert.equal(
    PRODUCT_WARRANTY_TEXT,
    "Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo"
  );
});

test("isColorAvailable: disponible si stock > 0, agotado si stock <= 0", () => {
  assert.equal(isColorAvailable({ stock: 1 }), true);
  assert.equal(isColorAvailable({ stock: 5 }), true);
  assert.equal(isColorAvailable({ stock: 0 }), false);
});

test("getDefaultSelectedColorId: selecciona el primer color con stock en el orden recibido", () => {
  const colors = [
    { id: "c1", stock: 0 },
    { id: "c2", stock: 3 },
    { id: "c3", stock: 1 },
  ];
  assert.equal(getDefaultSelectedColorId(colors), "c2");
});

test("getDefaultSelectedColorId: retorna null cuando ningún color tiene stock", () => {
  assert.equal(
    getDefaultSelectedColorId([
      { id: "c1", stock: 0 },
      { id: "c2", stock: 0 },
    ]),
    null
  );
  assert.equal(getDefaultSelectedColorId([]), null);
});

test("isAllOutOfStock: detecta todos agotados y lista vacía", () => {
  assert.equal(
    isAllOutOfStock([
      { stock: 0 },
      { stock: 0 },
    ]),
    true
  );
  assert.equal(
    isAllOutOfStock([
      { stock: 0 },
      { stock: 2 },
    ]),
    false
  );
  assert.equal(isAllOutOfStock([{ stock: 1 }]), false);
  assert.equal(isAllOutOfStock([]), true);
});

test("resolvePublicProductVisibility: no encontrado si es nulo, indefinido o inactivo; disponible si activo", () => {
  assert.equal(resolvePublicProductVisibility(null), "not_found");
  assert.equal(resolvePublicProductVisibility(undefined), "not_found");
  assert.equal(resolvePublicProductVisibility({ active: false }), "not_found");
  assert.equal(resolvePublicProductVisibility({ active: true }), "available");
});
