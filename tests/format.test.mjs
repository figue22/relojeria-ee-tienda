import test from "node:test";
import assert from "node:assert/strict";
import { formatCOP } from "../lib/format.ts";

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
