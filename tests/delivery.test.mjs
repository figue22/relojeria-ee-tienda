import test from "node:test";
import assert from "node:assert/strict";
import {
  DELIVERY_METHODS,
  LOCAL_DELIVERY_CITIES,
  LOCAL_DELIVERY_COSTS,
  getDeliveryQuote,
  validateDeliverySelection,
} from "../lib/delivery.ts";

test("delivery config exposes methods and local cities as single source", () => {
  assert.deepEqual(Object.values(DELIVERY_METHODS).sort(), [
    "INTERRAPIDISIMO",
    "LOCAL_DELIVERY",
    "STORE_PICKUP",
  ]);
  assert.deepEqual(Object.values(LOCAL_DELIVERY_CITIES).sort(), [
    "CHINCHINA",
    "MANIZALES",
    "VILLAMARIA",
  ]);
  assert.deepEqual(LOCAL_DELIVERY_COSTS, {
    CHINCHINA: 0,
    MANIZALES: 6000,
    VILLAMARIA: 5000,
  });
});

test("store pickup has no shipping cost and confirmed total equals subtotal", () => {
  const result = getDeliveryQuote(120000, { method: "STORE_PICKUP" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.quote, {
    shippingCost: 0,
    shippingCostConfirmed: true,
    total: 120000,
  });
});

test("local delivery Chinchina costs 0", () => {
  const result = getDeliveryQuote(100000, { method: "LOCAL_DELIVERY", city: "CHINCHINA" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.quote, {
    shippingCost: 0,
    shippingCostConfirmed: true,
    total: 100000,
  });
});

test("local delivery Manizales costs 6000", () => {
  const result = getDeliveryQuote(100000, { method: "LOCAL_DELIVERY", city: "MANIZALES" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.quote, {
    shippingCost: 6000,
    shippingCostConfirmed: true,
    total: 106000,
  });
});

test("local delivery Villamaria costs 5000", () => {
  const result = getDeliveryQuote(100000, { method: "LOCAL_DELIVERY", city: "VILLAMARIA" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.quote, {
    shippingCost: 5000,
    shippingCostConfirmed: true,
    total: 105000,
  });
});

test("Interrapidisimo has unconfirmed shipping and total equals subtotal", () => {
  const result = getDeliveryQuote(100000, { method: "INTERRAPIDISIMO" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.quote, {
    shippingCost: 0,
    shippingCostConfirmed: false,
    total: 100000,
  });
});

test("invalid delivery method is rejected", () => {
  assert.equal(validateDeliverySelection({ method: "DRONE" }).ok, false);
  assert.equal(validateDeliverySelection(null).ok, false);
  assert.equal(getDeliveryQuote(1000, { method: "DRONE" }).ok, false);
});

test("local delivery rejects invalid or missing city", () => {
  assert.equal(validateDeliverySelection({ method: "LOCAL_DELIVERY" }).ok, false);
  assert.equal(validateDeliverySelection({ method: "LOCAL_DELIVERY", city: "PEREIRA" }).ok, false);
  assert.equal(validateDeliverySelection({ method: "LOCAL_DELIVERY", city: "" }).ok, false);
  assert.equal(getDeliveryQuote(1000, { method: "LOCAL_DELIVERY", city: "PEREIRA" }).ok, false);
  assert.equal(getDeliveryQuote(1000, { method: "LOCAL_DELIVERY" }).ok, false);
});

test("local delivery accepts valid cities", () => {
  for (const city of ["CHINCHINA", "MANIZALES", "VILLAMARIA"]) {
    const validation = validateDeliverySelection({ method: "LOCAL_DELIVERY", city });
    assert.equal(validation.ok, true);
    assert.deepEqual(validation.value, { method: "LOCAL_DELIVERY", city });
  }
});

test("store pickup and Interrapidisimo selections are valid", () => {
  const pickup = validateDeliverySelection({ method: "STORE_PICKUP" });
  assert.equal(pickup.ok, true);
  assert.deepEqual(pickup.value, { method: "STORE_PICKUP" });
  const inter = validateDeliverySelection({ method: "INTERRAPIDISIMO" });
  assert.equal(inter.ok, true);
  assert.deepEqual(inter.value, { method: "INTERRAPIDISIMO" });
});

test("getDeliveryQuote rejects invalid subtotal", () => {
  const result = getDeliveryQuote(-1, { method: "STORE_PICKUP" });
  assert.equal(result.ok, false);
});
