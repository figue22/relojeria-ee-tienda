import test from "node:test";
import assert from "node:assert/strict";
import {
  getPageRange,
  hasCatalogFilters,
  mergeUniqueById,
  normalizeCatalogFilters,
  normalizePagination,
  normalizeSearchQuery,
} from "../lib/catalog.ts";

test("normalizePagination returns valid skip/take with defaults and limits", () => {
  assert.deepEqual(normalizePagination({ skip: 0, take: 8 }), { skip: 0, take: 8 });
  assert.deepEqual(normalizePagination({ skip: -5, take: 8 }), { skip: 0, take: 8 });
  assert.deepEqual(normalizePagination({ skip: 16.7, take: 0, pageSize: 12 }), {
    skip: 16,
    take: 12,
  });
});

test("getPageRange calculates skip/take from page", () => {
  assert.deepEqual(getPageRange({ page: 1, pageSize: 8 }), { skip: 0, take: 8 });
  assert.deepEqual(getPageRange({ page: 3, pageSize: 8 }), { skip: 16, take: 8 });
  assert.deepEqual(getPageRange({ page: 0, pageSize: 8 }), { skip: 0, take: 8 });
});

test("mergeUniqueById appends new items without duplicates by id", () => {
  const existing = [
    { id: "1", name: "A" },
    { id: "2", name: "B" },
  ];
  const incoming = [
    { id: "2", name: "B2" },
    { id: "3", name: "C" },
    { id: "3", name: "C2" },
  ];
  assert.deepEqual(mergeUniqueById(existing, incoming), [
    { id: "1", name: "A" },
    { id: "2", name: "B" },
    { id: "3", name: "C" },
  ]);
});

test("normalizeSearchQuery trims and treats empty/non-string as no query", () => {
  assert.equal(normalizeSearchQuery("  Rolex  Submariner  "), "Rolex Submariner");
  assert.equal(normalizeSearchQuery("   "), "");
  assert.equal(normalizeSearchQuery(""), "");
  assert.equal(normalizeSearchQuery(null), "");
  assert.equal(normalizeSearchQuery(undefined), "");
  assert.equal(normalizeSearchQuery(123), "");
});

test("normalizeCatalogFilters normalizes fields and ignores invalid values", () => {
  assert.deepEqual(normalizeCatalogFilters({ q: "  casio  ", brandId: " b1 ", color: "  Azul  " }), {
    q: "casio",
    brandId: "b1",
    color: "Azul",
  });
  assert.deepEqual(normalizeCatalogFilters({ q: " ", brandId: null, color: 1 }), {
    q: "",
    brandId: "",
    color: "",
  });
  assert.deepEqual(normalizeCatalogFilters(), { q: "", brandId: "", color: "" });
});

test("hasCatalogFilters detects active criteria", () => {
  assert.equal(hasCatalogFilters({ q: "", brandId: "", color: "" }), false);
  assert.equal(hasCatalogFilters({ q: "rolex", brandId: "", color: "" }), true);
  assert.equal(hasCatalogFilters({ q: "", brandId: "b1", color: "" }), true);
  assert.equal(hasCatalogFilters({ q: "", brandId: "", color: "Negro" }), true);
});
