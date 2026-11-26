export const ALLOWED_PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedProductImageType =
  (typeof ALLOWED_PRODUCT_IMAGE_TYPES)[number];

export const MAX_PRODUCT_IMAGE_BYTES = 4 * 1024 * 1024;

export type ImageFileMeta = {
  name?: string;
  type?: string;
  size?: number;
};

export type ImageValidationResult =
  | { ok: true }
  | { ok: false; error: string };

function isMissingImage(file: ImageFileMeta | null | undefined): boolean {
  if (!file) return true;
  const name = typeof file.name === "string" ? file.name.trim() : "";
  const type = typeof file.type === "string" ? file.type.trim() : "";
  const size = typeof file.size === "number" ? file.size : 0;
  return !name && !type && size === 0;
}

export function validateProductImage(
  file: ImageFileMeta | null | undefined,
  options: { required: boolean },
): ImageValidationResult {
  if (isMissingImage(file)) {
    if (options.required) {
      return { ok: false, error: "La imagen del producto es obligatoria." };
    }
    return { ok: true };
  }

  const type = typeof file?.type === "string" ? file.type : "";
  if (!ALLOWED_PRODUCT_IMAGE_TYPES.includes(type as AllowedProductImageType)) {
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
  if (size > MAX_PRODUCT_IMAGE_BYTES) {
    return {
      ok: false,
      error: "La imagen supera el tamaño máximo permitido de 4 MB.",
    };
  }

  return { ok: true };
}
