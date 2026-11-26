import {
  ALLOWED_PRODUCT_IMAGE_TYPES,
  MAX_PRODUCT_IMAGE_BYTES,
} from "./admin/product-image.ts";
import type {
  AllowedProductImageType,
  ImageFileMeta,
  ImageValidationResult,
} from "./admin/product-image.ts";

export const SITE_IMAGE_KEYS = [
  "catalogHero",
  "footerFeature",
  "aboutHero",
] as const;

export type SiteImageKey = (typeof SITE_IMAGE_KEYS)[number];

export type SiteImage = {
  key: SiteImageKey;
  label: string;
  src: string;
  alt: string;
};

export const SITE_IMAGE_DEFAULTS: Record<SiteImageKey, Omit<SiteImage, "key">> = {
  catalogHero: {
    label: "Imagen del catálogo",
    src: "/images/QuienesSomos.jpeg",
    alt: "",
  },
  footerFeature: {
    label: "Imagen del pie de página",
    src: "/images/Imagen5.jpeg",
    alt: "",
  },
  aboutHero: {
    label: "Imagen de Quiénes somos",
    src: "/images/QuienesSomos.jpeg",
    alt: "Fachada de Relojería EE en Chinchiná, Caldas",
  },
};

export const ALLOWED_SITE_IMAGE_TYPES = ALLOWED_PRODUCT_IMAGE_TYPES;
export const MAX_SITE_IMAGE_BYTES = MAX_PRODUCT_IMAGE_BYTES;

export function isAllowedSiteImageKey(key: unknown): key is SiteImageKey {
  return (
    typeof key === "string" &&
    (SITE_IMAGE_KEYS as readonly string[]).includes(key)
  );
}

export function getDefaultSiteImage(key: SiteImageKey): SiteImage {
  return { key, ...SITE_IMAGE_DEFAULTS[key] };
}

export function resolveSiteImage(
  key: SiteImageKey,
  configured: { src?: unknown; alt?: unknown } | null | undefined,
): SiteImage {
  const fallback = getDefaultSiteImage(key);
  const src = typeof configured?.src === "string" ? configured.src.trim() : "";
  const alt = typeof configured?.alt === "string" ? configured.alt.trim() : "";
  return { ...fallback, src: src || fallback.src, alt: alt || fallback.alt };
}

function isMissingSiteImage(file: ImageFileMeta | null | undefined): boolean {
  if (!file) return true;
  const name = typeof file.name === "string" ? file.name.trim() : "";
  const type = typeof file.type === "string" ? file.type.trim() : "";
  const size = typeof file.size === "number" ? file.size : 0;
  return !name && !type && size === 0;
}

export function validateSiteImageFile(
  file: ImageFileMeta | null | undefined,
): ImageValidationResult {
  if (isMissingSiteImage(file)) {
    return { ok: false, error: "La imagen del sitio es obligatoria." };
  }

  const type = typeof file?.type === "string" ? file.type : "";
  if (!ALLOWED_SITE_IMAGE_TYPES.includes(type as AllowedProductImageType)) {
    return {
      ok: false,
      error:
        "Formato de imagen no permitido. Solo se aceptan archivos JPG, PNG o WebP.",
    };
  }

  const size = typeof file?.size === "number" ? file.size : 0;
  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, error: "El archivo de imagen no es válido." };
  }
  if (size > MAX_SITE_IMAGE_BYTES) {
    return {
      ok: false,
      error: "La imagen supera el tamaño máximo permitido de 4 MB.",
    };
  }

  return { ok: true };
}
