import test from "node:test";
import assert from "node:assert/strict";
import { site } from "../lib/site.ts";
import {
  ABOUT_DELIVERY_ITEMS,
  ABOUT_IMAGE,
  ABOUT_WHATSAPP_URL,
} from "../lib/about-content.ts";

test("HU-30 publica la dirección y el horario definitivos sin texto de prueba", () => {
  assert.equal(site.address, "Carrera 9 bis #12-11 central - Chinchiná Caldas");
  assert.equal(site.schedule, "De lunes a sábado de 9:00 a. m. a 9:00 p. m.");
  assert.doesNotMatch(JSON.stringify(site), /dato de prueba|Dirección de prueba/i);
});

test("HU-30 publica los tres párrafos de presentación aprobados", () => {
  assert.equal(site.presentation.length, 3);
  assert.match(site.presentation[0], /bodega mayorista especializada en relojería y gorras de alta calidad/);
  assert.match(site.presentation[1], /combinen estilo, calidad y buenos precios/);
  assert.match(site.presentation[2], /aliado para quienes sueñan con emprender/);
});

test("HU-30 usa la foto y el Facebook confirmados", () => {
  assert.equal(ABOUT_IMAGE, "/images/QuienesSomos.jpeg");
  const facebook = site.socials.find((social) => social.label === "Facebook");
  assert.ok(facebook);
  assert.equal(facebook.href, "https://www.facebook.com/profile.php?id=61590861265743");
  assert.equal(facebook.text, "La Relojería EE");
});

test("HU-30 muestra las formas de entrega vigentes sin costo fijo de Interrapidísimo", () => {
  assert.equal(ABOUT_DELIVERY_ITEMS.length, 3);
  assert.deepEqual(
    ABOUT_DELIVERY_ITEMS.map((item) => item.title),
    ["Recogida en el local", "Domicilio", "Otras ciudades"],
  );
  assert.match(ABOUT_DELIVERY_ITEMS[0].detail, /Gratis/);
  assert.match(ABOUT_DELIVERY_ITEMS[1].detail, /Chinchiná gratis; Manizales \$6\.000; Villamaría \$5\.000/);
  assert.match(ABOUT_DELIVERY_ITEMS[2].detail, /Interrapidísimo con costo por confirmar/);
});

test("HU-30 construye el WhatsApp desde el número configurado", () => {
  assert.match(
    ABOUT_WHATSAPP_URL,
    /^https:\/\/wa\.me\/573014133930\?text=/,
  );
  assert.match(
    decodeURIComponent(ABOUT_WHATSAPP_URL),
    /Hola, quiero información sobre Relojería EE/,
  );
});
