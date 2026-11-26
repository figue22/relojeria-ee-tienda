import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_PREPARED_IMAGE_BYTES,
  fitWithinMaxEdge,
  imagePrepErrorMessage,
  isHeicCandidate,
  isPreparedImageTooLarge,
  preparedFileName,
} from "../lib/image-prep.ts";

test("isHeicCandidate detects iPhone HEIC by MIME or extension", () => {
  assert.equal(isHeicCandidate("IMG_0001.HEIC", "image/heic"), true);
  assert.equal(isHeicCandidate("IMG_0001.heif", "application/octet-stream"), true);
  assert.equal(isHeicCandidate("IMG_0001.HEIC", "image/jpeg"), true);
  assert.equal(isHeicCandidate("IMG_0001.jpg", "image/jpeg"), false);
  assert.equal(isHeicCandidate("foto.png", "image/png"), false);
});

test("fitWithinMaxEdge reduces the longest side and keeps the aspect ratio", () => {
  assert.deepEqual(fitWithinMaxEdge(4032, 3024, 1600), {
    width: 1600,
    height: 1200,
    changed: true,
  });
  assert.deepEqual(fitWithinMaxEdge(3024, 4032, 2000), {
    width: 1500,
    height: 2000,
    changed: true,
  });
});

test("fitWithinMaxEdge never enlarges small images", () => {
  assert.deepEqual(fitWithinMaxEdge(1000, 800, 1600), {
    width: 1000,
    height: 800,
    changed: false,
  });
  assert.deepEqual(fitWithinMaxEdge(1600, 1200, 1600), {
    width: 1600,
    height: 1200,
    changed: false,
  });
});

test("fitWithinMaxEdge rejects invalid dimensions", () => {
  assert.throws(() => fitWithinMaxEdge(0, 100, 1600), /Dimensiones/);
  assert.throws(() => fitWithinMaxEdge(100, 100, 0), /Dimensiones/);
});

test("preparedFileName uses jpg for HEIC and preserves png", () => {
  assert.equal(preparedFileName("IMG_1234.HEIC", "image/jpeg"), "IMG_1234.jpg");
  assert.equal(preparedFileName("logo.png", "image/png"), "logo.png");
  assert.equal(preparedFileName("Foto iPhone.heic", "image/jpeg"), "Foto-iPhone.jpg");
  assert.equal(preparedFileName("sin-extension", "image/jpeg"), "sin-extension.jpg");
});

test("isPreparedImageTooLarge enforces the 4 MiB boundary", () => {
  assert.equal(MAX_PREPARED_IMAGE_BYTES, 4 * 1024 * 1024);
  assert.equal(isPreparedImageTooLarge(4 * 1024 * 1024), false);
  assert.equal(isPreparedImageTooLarge(4 * 1024 * 1024 + 1), true);
});

test("imagePrepErrorMessage gives actionable Spanish guidance", () => {
  assert.match(imagePrepErrorMessage("heic-unsupported"), /Más compatible/);
  assert.match(imagePrepErrorMessage("too-large"), /4 MB/);
  assert.match(imagePrepErrorMessage("decode-failed"), /No pudimos preparar/);
});
