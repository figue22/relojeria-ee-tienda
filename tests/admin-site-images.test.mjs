import test from "node:test";
import assert from "node:assert/strict";
import {
  listSiteImages,
  saveSiteImage,
} from "../lib/admin/site-images.ts";
import { SITE_IMAGE_KEYS, getDefaultSiteImage } from "../lib/site-images.ts";

function createFakeDb(initialRows = []) {
  const state = {
    rows: initialRows.map((row) => ({ ...row })),
    upserts: [],
  };
  const db = {
    siteImage: {
      findMany: async () => state.rows.map((row) => ({ ...row })),
      upsert: async (args) => {
        state.upserts.push(args);
        const row = {
          key: args.where.key,
          imageUrl: args.create.imageUrl,
          alt: args.create.alt,
          updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        };
        const index = state.rows.findIndex((item) => item.key === row.key);
        if (index === -1) state.rows.push(row);
        else state.rows[index] = row;
        return row;
      },
    },
  };
  return { db, state };
}

function validFile() {
  return { name: "hero.jpg", type: "image/jpeg", size: 1024 };
}

test("listSiteImages exposes the three defaults and honors configured rows", async () => {
  const fallbackDb = createFakeDb();
  const fallback = await listSiteImages(fallbackDb.db);
  assert.deepEqual(
    fallback.map((image) => image.key),
    [...SITE_IMAGE_KEYS],
  );
  for (const image of fallback) {
    assert.equal(image.src, getDefaultSiteImage(image.key).src);
  }

  const configuredDb = createFakeDb([
    {
      key: "aboutHero",
      imageUrl: "https://res.cloudinary.com/demo/image/upload/site/about.jpg",
      alt: "Foto configurable",
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    },
  ]);
  const configured = await listSiteImages(configuredDb.db);
  const about = configured.find((image) => image.key === "aboutHero");
  assert.equal(
    about.src,
    "https://res.cloudinary.com/demo/image/upload/site/about.jpg",
  );
  assert.equal(about.alt, "Foto configurable");
});

test("saveSiteImage rejects invalid key without uploading or writing", async () => {
  const { db, state } = createFakeDb();
  const uploads = [];
  const result = await saveSiteImage(
    db,
    async (file) => {
      uploads.push(file);
      return "https://res.cloudinary.com/demo/image/upload/site/h.jpg";
    },
    { key: "banner", file: validFile() },
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /imagen/i);
  assert.equal(uploads.length, 0);
  assert.equal(state.upserts.length, 0);
});

test("saveSiteImage rejects invalid type without uploading or writing", async () => {
  const { db, state } = createFakeDb();
  const uploads = [];
  const result = await saveSiteImage(
    db,
    async (file) => {
      uploads.push(file);
      return "https://res.cloudinary.com/demo/image/upload/site/h.jpg";
    },
    {
      key: "catalogHero",
      file: { name: "banner.gif", type: "image/gif", size: 1024 },
    },
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /formato/i);
  assert.equal(uploads.length, 0);
  assert.equal(state.upserts.length, 0);
});

test("saveSiteImage rejects oversized file without uploading or writing", async () => {
  const { db, state } = createFakeDb();
  const uploads = [];
  const result = await saveSiteImage(
    db,
    async (file) => {
      uploads.push(file);
      return "https://res.cloudinary.com/demo/image/upload/site/h.jpg";
    },
    {
      key: "catalogHero",
      file: {
        name: "hero.png",
        type: "image/png",
        size: 5 * 1024 * 1024 + 1,
      },
    },
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /tamaño/i);
  assert.equal(uploads.length, 0);
  assert.equal(state.upserts.length, 0);
});

test("saveSiteImage preserves previous image when upload fails", async () => {
  const previous = {
    key: "footerFeature",
    imageUrl: "https://res.cloudinary.com/demo/image/upload/site/old.jpg",
    alt: "Anterior",
  };
  const { db, state } = createFakeDb([previous]);
  const result = await saveSiteImage(
    db,
    async () => {
      throw new Error("CLOUDINARY_SECRET=abc123");
    },
    { key: "footerFeature", file: validFile() },
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /anterior se conserv/i);
  assert.doesNotMatch(result.error, /abc123|CLOUDINARY/i);
  assert.equal(state.rows[0].imageUrl, previous.imageUrl);
  assert.equal(state.upserts.length, 0);
});

test("saveSiteImage upserts the uploaded URL for a valid file", async () => {
  const { db, state } = createFakeDb();
  const uploaded = "https://res.cloudinary.com/demo/image/upload/site/new.jpg";
  const result = await saveSiteImage(
    db,
    async () => uploaded,
    { key: "catalogHero", file: validFile() },
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.image.src, uploaded);
  assert.equal(state.upserts.length, 1);
  assert.equal(state.rows[0].key, "catalogHero");
  assert.equal(state.rows[0].imageUrl, uploaded);
});
