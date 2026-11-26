export const MAX_PREPARED_IMAGE_BYTES = 4 * 1024 * 1024;
export const PRODUCT_IMAGE_MAX_EDGE = 1600;
export const SITE_IMAGE_MAX_EDGE = 2000;

export type ImagePrepErrorReason =
  | "heic-unsupported"
  | "too-large"
  | "decode-failed";

export type ImageDimensions = {
  width: number;
  height: number;
};

export type FittedImageDimensions = ImageDimensions & {
  changed: boolean;
};

const ERROR_MESSAGES: Record<ImagePrepErrorReason, string> = {
  "heic-unsupported":
    "No pudimos leer esta foto HEIC. Configura el iPhone en Ajustes → Cámara → Formatos → Más compatible o envía un archivo JPG.",
  "too-large":
    "La imagen preparada supera el tamaño máximo de 4 MB. Usa una foto más pequeña.",
  "decode-failed":
    "No pudimos preparar la imagen. Intenta con otro archivo JPG, PNG, WebP o HEIC.",
};

function isPositiveFiniteNumber(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function isHeicCandidate(name: string, type: string): boolean {
  const normalizedType =
    typeof type === "string" ? type.toLowerCase().trim() : "";
  const normalizedName =
    typeof name === "string" ? name.toLowerCase().trim() : "";

  return (
    normalizedType === "image/heic" ||
    normalizedType === "image/heif" ||
    normalizedType === "image/heic-sequence" ||
    normalizedType === "image/heif-sequence" ||
    /\.(heic|heif)$/.test(normalizedName)
  );
}

export function fitWithinMaxEdge(
  width: number,
  height: number,
  maxEdge: number,
): FittedImageDimensions {
  const normalizedWidth = Math.floor(width);
  const normalizedHeight = Math.floor(height);
  const normalizedMaxEdge = Math.floor(maxEdge);

  if (
    !isPositiveFiniteNumber(normalizedWidth) ||
    !isPositiveFiniteNumber(normalizedHeight) ||
    !isPositiveFiniteNumber(normalizedMaxEdge)
  ) {
    throw new RangeError("Dimensiones de imagen no válidas.");
  }

  const longestEdge = Math.max(normalizedWidth, normalizedHeight);
  if (longestEdge <= normalizedMaxEdge) {
    return {
      width: normalizedWidth,
      height: normalizedHeight,
      changed: false,
    };
  }

  const scale = normalizedMaxEdge / longestEdge;
  return {
    width: Math.max(1, Math.round(normalizedWidth * scale)),
    height: Math.max(1, Math.round(normalizedHeight * scale)),
    changed: true,
  };
}

export function preparedFileName(originalName: string, outputType: string): string {
  const extension = outputType === "image/png" ? "png" : "jpg";
  const source = typeof originalName === "string" ? originalName : "";
  const withoutExtension = source.replace(/\.[^./\\]+$/, "").trim();
  const safeBase = withoutExtension
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");

  return `${safeBase || "imagen"}.${extension}`;
}

export function isPreparedImageTooLarge(size: number): boolean {
  return !Number.isFinite(size) || size <= 0 || size > MAX_PREPARED_IMAGE_BYTES;
}

export function imagePrepErrorMessage(reason: ImagePrepErrorReason): string {
  return ERROR_MESSAGES[reason] ?? ERROR_MESSAGES["decode-failed"];
}
