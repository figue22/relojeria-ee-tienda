import test from "node:test";
import assert from "node:assert/strict";
import {
  LEGAL_DATA_URL,
  LEGAL_REVIEW_STATUS,
  LEGAL_SECTIONS,
} from "../lib/legal-content.ts";

const guaranteeText =
  "Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo";

function sectionText(section) {
  return section.paragraphs.join(" ");
}

test("legal content exposes the four required sections with unique anchors", () => {
  assert.deepEqual(
    LEGAL_SECTIONS.map((section) => section.id),
    ["garantia", "terminos", "datos-personales", "devoluciones"],
  );
  assert.equal(new Set(LEGAL_SECTIONS.map((section) => section.id)).size, 4);
});

test("legal content keeps the business guarantee rule verbatim", () => {
  const garantia = LEGAL_SECTIONS.find((section) => section.id === "garantia");
  assert.ok(garantia);
  assert.ok(sectionText(garantia).includes(guaranteeText));
  assert.ok(sectionText(garantia).includes("Ley 1480/2011"));
});

test("legal content covers prices, payment and consumer law", () => {
  const terminos = LEGAL_SECTIONS.find((section) => section.id === "terminos");
  const devoluciones = LEGAL_SECTIONS.find((section) => section.id === "devoluciones");
  assert.ok(terminos);
  assert.ok(devoluciones);
  assert.ok(sectionText(terminos).includes("COP"));
  assert.ok(sectionText(terminos).includes("no recibe ni almacena datos de tarjetas"));
  assert.ok(sectionText(terminos).includes("3 horas"));
  assert.ok(sectionText(devoluciones).includes("Ley 1480/2011"));
});

test("privacy section follows Law 1581 and avoids card data", () => {
  const datos = LEGAL_SECTIONS.find((section) => section.id === "datos-personales");
  assert.ok(datos);
  assert.ok(sectionText(datos).includes("Ley 1581/2012"));
  assert.ok(sectionText(datos).includes("hash"));
  assert.ok(sectionText(datos).includes("no solicita ni almacena datos de tarjetas"));
});

test("legal content has no placeholder text", () => {
  const allText = LEGAL_SECTIONS.map(sectionText).join(" ");
  assert.ok(!allText.includes("provisional"));
  assert.ok(!allText.includes("se publicarán aquí"));
});

test("checkout points to the personal data anchor and review stays pending", () => {
  assert.equal(LEGAL_DATA_URL, "/legales#datos-personales");
  assert.match(LEGAL_REVIEW_STATUS, /pendiente de revisión legal/);
});
