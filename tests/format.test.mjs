import test from "node:test";
import assert from "node:assert/strict";
import { formatAdminCreatedAt, formatCOP } from "../lib/format.ts";

test("formatCOP formats COP in es-CO", () => {
  const expected = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(189900);
  assert.equal(formatCOP(189900), expected);
});

test("formatCOP handles zero and large values", () => {
  const fmt = (n) =>
    new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(n);
  assert.equal(formatCOP(0), fmt(0));
  assert.equal(formatCOP(1250000), fmt(1250000));
});

test("formatAdminCreatedAt is deterministic for hydration", () => {
  assert.equal(formatAdminCreatedAt("2026-11-26T05:09:00.000Z"), "26/11/26, 12:09 a. m.");
  assert.equal(formatAdminCreatedAt("2026-11-19T19:53:00.000Z"), "19/11/26, 2:53 p. m.");
});

test("formatAdminCreatedAt handles empty and invalid dates", () => {
  assert.equal(formatAdminCreatedAt(""), "—");
  assert.equal(formatAdminCreatedAt("not-a-date"), "—");
});
