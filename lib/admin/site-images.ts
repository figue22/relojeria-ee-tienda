import {
  SITE_IMAGE_KEYS,
  getDefaultSiteImage,
  isAllowedSiteImageKey,
  resolveSiteImage,
  validateSiteImageFile,
} from "../site-images.ts";
import type { SiteImage } from "../site-images.ts";
import type { ImageFileMeta } from "./product-image.ts";

export type SiteImageListItem = SiteImage & { updatedAt: string | null };

export type SiteImageSaveResult =
  | { ok: true; image: SiteImage }
  | { ok: false; error: string };

export type SiteImageUploader = (file: unknown) => Promise<unknown>;

type SiteImageInput = {
  key: unknown;
  file: unknown;
};

type SiteImageRow = {
  key?: unknown;
  imageUrl?: unknown;
  alt?: unknown;
  updatedAt?: unknown;
};

type SiteImageDb = {
  siteImage: {
    findMany: (...args: never[]) => Promise<unknown>;
    upsert: (...args: never[]) => Promise<unknown>;
  };
};

const UPLOAD_FAILURE_MESSAGE =
  "No se pudo guardar la imagen. La imagen anterior se conservó.";

function asRows(value: unknown): SiteImageRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row) => !!row && typeof row === "object") as SiteImageRow[];
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toIsoDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return typeof value === "string" && value.length > 0 ? value : null;
}

export async function listSiteImages(db: unknown): Promise<SiteImageListItem[]> {
  const client = db as SiteImageDb;
  const rows = asRows(
    await client.siteImage.findMany({
      where: { key: { in: [...SITE_IMAGE_KEYS] } },
    } as never),
  );
  const byKey = new Map<string, SiteImageRow>();
  for (const row of rows) {
    const key = asText(row.key);
    if (key) byKey.set(key, row);
  }

  return SITE_IMAGE_KEYS.map(
    (key) => {
      const row = byKey.get(key);
      return {
        ...resolveSiteImage(key, {
          src: row?.imageUrl,
          alt: row?.alt,
        }),
        updatedAt: row ? toIsoDate(row.updatedAt) : null,
      };
    },
  );
}

export async function saveSiteImage(
  db: unknown,
  upload: SiteImageUploader,
  input: SiteImageInput,
): Promise<SiteImageSaveResult> {
  if (!isAllowedSiteImageKey(input.key)) {
    return {
      ok: false,
      error: "Selecciona una imagen válida.",
    };
  }

  const file = input.file as ImageFileMeta | null | undefined;
  const validated = validateSiteImageFile(file);
  if (!validated.ok) return validated;

  let uploaded: unknown;
  try {
    uploaded = await upload(file);
  } catch {
    return { ok: false, error: UPLOAD_FAILURE_MESSAGE };
  }

  const imageUrl = asText(uploaded);
  if (!imageUrl) return { ok: false, error: UPLOAD_FAILURE_MESSAGE };

  const image = getDefaultSiteImage(input.key);
  try {
    await (db as SiteImageDb).siteImage.upsert({
      where: { key: input.key },
      create: {
        key: input.key,
        imageUrl,
        alt: image.alt,
      },
      update: {
        imageUrl,
        alt: image.alt,
      },
    } as never);
  } catch {
    return { ok: false, error: UPLOAD_FAILURE_MESSAGE };
  }

  return { ok: true, image: { ...image, src: imageUrl } };
}
