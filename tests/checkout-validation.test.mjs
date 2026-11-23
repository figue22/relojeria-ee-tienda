import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeColombianPhone,
  validateCheckoutInput,
} from "../lib/checkout/validation.ts";

function baseInput(overrides = {}) {
  return {
    customerName: "Ana Pérez",
    customerPhone: "3001234567",
    customerEmail: "",
    observations: "",
    dataConsentAccepted: true,
    deliveryMethod: "STORE_PICKUP",
    localDeliveryCity: "",
    customerAddress: "",
    customerCity: "",
    customerDepartment: "",
    ...overrides,
  };
}

test("normalizeColombianPhone accepts 10 digits starting with 3 with or without spaces", () => {
  assert.equal(normalizeColombianPhone("3001234567"), "3001234567");
  assert.equal(normalizeColombianPhone("300 123 4567"), "3001234567");
  assert.equal(normalizeColombianPhone(" 301 413 3930 "), "3014133930");
});

test("normalizeColombianPhone rejects invalid numbers", () => {
  assert.equal(normalizeColombianPhone("2001234567"), null);
  assert.equal(normalizeColombianPhone("300123456"), null);
  assert.equal(normalizeColombianPhone("30012345678"), null);
  assert.equal(normalizeColombianPhone("30a1234567"), null);
  assert.equal(normalizeColombianPhone(""), null);
  assert.equal(normalizeColombianPhone(null), null);
});

test("validateCheckoutInput accepts valid store pickup input and normalizes values", () => {
  const result = validateCheckoutInput(
    baseInput({
      customerName: "  Ana Pérez  ",
      customerPhone: "300 123 4567",
      customerEmail: " ana@example.com ",
      observations: "  Entregar en la tarde  ",
    })
  );
  assert.equal(result.ok, true);
  assert.equal(result.value.customerName, "Ana Pérez");
  assert.equal(result.value.customerPhone, "3001234567");
  assert.equal(result.value.customerEmail, "ana@example.com");
  assert.equal(result.value.observations, "Entregar en la tarde");
  assert.equal(result.value.dataConsentAccepted, true);
  assert.deepEqual(result.value.delivery, { method: "STORE_PICKUP" });
  assert.equal(result.value.customerAddress, null);
});

test("validateCheckoutInput accepts valid local delivery and Interrapidisimo inputs", () => {
  const local = validateCheckoutInput(
    baseInput({
      deliveryMethod: "LOCAL_DELIVERY",
      localDeliveryCity: "MANIZALES",
      customerAddress: "Cra 23 #10-10",
    })
  );
  assert.equal(local.ok, true);
  assert.deepEqual(local.value.delivery, { method: "LOCAL_DELIVERY", city: "MANIZALES" });
  assert.equal(local.value.customerAddress, "Cra 23 #10-10");

  const inter = validateCheckoutInput(
    baseInput({
      deliveryMethod: "INTERRAPIDISIMO",
      customerCity: "Bogotá",
      customerDepartment: "Cundinamarca",
      customerAddress: "Calle 1 #2-3",
    })
  );
  assert.equal(inter.ok, true);
  assert.deepEqual(inter.value.delivery, { method: "INTERRAPIDISIMO" });
  assert.equal(inter.value.customerCity, "Bogotá");
  assert.equal(inter.value.customerDepartment, "Cundinamarca");
  assert.equal(inter.value.customerAddress, "Calle 1 #2-3");
});

test("validateCheckoutInput reports required fields", () => {
  const result = validateCheckoutInput(
    baseInput({
      customerName: " ",
      customerPhone: "",
      dataConsentAccepted: false,
      deliveryMethod: "",
    })
  );
  assert.equal(result.ok, false);
  assert.equal(typeof result.fieldErrors.customerName, "string");
  assert.equal(typeof result.fieldErrors.customerPhone, "string");
  assert.equal(typeof result.fieldErrors.dataConsentAccepted, "string");
  assert.equal(typeof result.fieldErrors.deliveryMethod, "string");
});

test("validateCheckoutInput validates phone and optional email format per field", () => {
  const badPhone = validateCheckoutInput(baseInput({ customerPhone: "2123456789" }));
  assert.equal(badPhone.ok, false);
  assert.equal(typeof badPhone.fieldErrors.customerPhone, "string");
  assert.equal(badPhone.fieldErrors.customerEmail, undefined);

  const badEmail = validateCheckoutInput(baseInput({ customerEmail: "correo-malo" }));
  assert.equal(badEmail.ok, false);
  assert.equal(typeof badEmail.fieldErrors.customerEmail, "string");

  const okNoEmail = validateCheckoutInput(baseInput({ customerEmail: "   " }));
  assert.equal(okNoEmail.ok, true);
  assert.equal(okNoEmail.value.customerEmail, null);
});

test("validateCheckoutInput rejects observations longer than 300 characters", () => {
  const result = validateCheckoutInput(baseInput({ observations: "a".repeat(301) }));
  assert.equal(result.ok, false);
  assert.equal(typeof result.fieldErrors.observations, "string");

  const ok = validateCheckoutInput(baseInput({ observations: "a".repeat(300) }));
  assert.equal(ok.ok, true);
  assert.equal(ok.value.observations?.length, 300);
});

test("validateCheckoutInput requires delivery-specific fields", () => {
  const localMissing = validateCheckoutInput(
    baseInput({ deliveryMethod: "LOCAL_DELIVERY", localDeliveryCity: "", customerAddress: "" })
  );
  assert.equal(localMissing.ok, false);
  assert.equal(typeof localMissing.fieldErrors.localDeliveryCity, "string");
  assert.equal(typeof localMissing.fieldErrors.customerAddress, "string");

  const localBadCity = validateCheckoutInput(
    baseInput({ deliveryMethod: "LOCAL_DELIVERY", localDeliveryCity: "PEREIRA", customerAddress: "Calle 1" })
  );
  assert.equal(localBadCity.ok, false);
  assert.equal(typeof localBadCity.fieldErrors.localDeliveryCity, "string");

  const interMissing = validateCheckoutInput(
    baseInput({ deliveryMethod: "INTERRAPIDISIMO", customerCity: "", customerDepartment: "", customerAddress: "" })
  );
  assert.equal(interMissing.ok, false);
  assert.equal(typeof interMissing.fieldErrors.customerCity, "string");
  assert.equal(typeof interMissing.fieldErrors.customerDepartment, "string");
  assert.equal(typeof interMissing.fieldErrors.customerAddress, "string");
});
