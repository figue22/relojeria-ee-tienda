import test from "node:test";
import assert from "node:assert/strict";
import {
  getShippingDeliveryLabel,
  normalizeShippingGuideInput,
  SHIPPING_GUIDE_MAX_LENGTH,
  validateShippingGuideRegistration,
} from "../lib/admin/shipping.ts";

test("validateShippingGuideRegistration requires guide for Interrapidísimo", () => {
  const result = validateShippingGuideRegistration({
    deliveryMethod: "INTERRAPIDISIMO",
    guide: "   ",
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "invalid_guide");
});

test("validateShippingGuideRegistration normalizes Interrapidísimo guide", () => {
  const result = validateShippingGuideRegistration({
    deliveryMethod: "INTERRAPIDISIMO",
    guide: "  ABC  123  ",
  });
  assert.deepEqual(result, { ok: true, value: { shippingGuide: "ABC 123" } });
});

test("validateShippingGuideRegistration rejects guide for own/local delivery", () => {
  for (const deliveryMethod of ["STORE_PICKUP", "LOCAL_DELIVERY"]) {
    const result = validateShippingGuideRegistration({ deliveryMethod, guide: "G-1" });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "guide_not_allowed");
  }
});

test("validateShippingGuideRegistration rejects long and invalid guides", () => {
  assert.equal(
    validateShippingGuideRegistration({
      deliveryMethod: "INTERRAPIDISIMO",
      guide: "x".repeat(SHIPPING_GUIDE_MAX_LENGTH + 1),
    }).reason,
    "invalid_guide",
  );
  assert.equal(normalizeShippingGuideInput(123), null);
});

test("getShippingDeliveryLabel renders each method", () => {
  assert.equal(getShippingDeliveryLabel({ deliveryMethod: "STORE_PICKUP" }), "Recoger en el local");
  assert.equal(
    getShippingDeliveryLabel({ deliveryMethod: "LOCAL_DELIVERY", customerCity: "MANIZALES" }),
    "Domicilio local - Manizales",
  );
  assert.equal(
    getShippingDeliveryLabel({
      deliveryMethod: "INTERRAPIDISIMO",
      customerCity: "Bogotá",
      customerDepartment: "Cundinamarca",
    }),
    "Interrapidísimo - Bogotá, Cundinamarca",
  );
});
