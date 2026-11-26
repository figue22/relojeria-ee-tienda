"use client";

import {
  fitWithinMaxEdge,
  imagePrepErrorMessage,
  isHeicCandidate,
  isPreparedImageTooLarge,
  preparedFileName,
  type ImagePrepErrorReason,
} from "@/lib/image-prep";

export type PreparedImageFile = {
  file: File;
  convertedFromHeic: boolean;
  resized: boolean;
};

export class ImagePrepError extends Error {
  readonly reason: ImagePrepErrorReason;

  constructor(reason: ImagePrepErrorReason) {
    super(imagePrepErrorMessage(reason));
    this.name = "ImagePrepError";
    this.reason = reason;
  }
}

function releaseBitmap(bitmap: ImageBitmap): void {
  if (typeof bitmap.close === "function") bitmap.close();
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 1;
  canvas.height = 1;
  canvas.getContext("2d")?.clearRect(0, 0, 1, 1);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new ImagePrepError("decode-failed"));
      },
      type,
      quality,
    );
  });
}

async function decodeImage(
  file: File,
): Promise<{ bitmap: ImageBitmap; convertedFromHeic: boolean }> {
  if (isHeicCandidate(file.name, file.type)) {
    try {
      const { heicTo } = await import("heic-to");
      const bitmap = await heicTo({
        blob: file,
        type: "bitmap",
        options: { imageOrientation: "from-image" },
      });
      return { bitmap, convertedFromHeic: true };
    } catch {
      throw new ImagePrepError("heic-unsupported");
    }
  }

  try {
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    return { bitmap, convertedFromHeic: false };
  } catch {
    throw new ImagePrepError("decode-failed");
  }
}

function toOutputFile(blob: Blob, originalName: string, type: string): File {
  return new File([blob], preparedFileName(originalName, type), {
    type,
    lastModified: Date.now(),
  });
}

export async function prepareImageFile(
  file: File,
  options: { maxEdge: number },
): Promise<PreparedImageFile> {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ImagePrepError("decode-failed");
  }

  const { bitmap, convertedFromHeic } = await decodeImage(file);
  let target;

  try {
    target = fitWithinMaxEdge(bitmap.width, bitmap.height, options.maxEdge);
  } catch {
    releaseBitmap(bitmap);
    throw new ImagePrepError("decode-failed");
  }

  const outputType =
    !convertedFromHeic && file.type === "image/png"
      ? "image/png"
      : "image/jpeg";

  if (
    !convertedFromHeic &&
    !target.changed &&
    !isPreparedImageTooLarge(file.size)
  ) {
    releaseBitmap(bitmap);
    return { file, convertedFromHeic: false, resized: false };
  }

  const canvas = document.createElement("canvas");
  let blob: Blob;

  try {
    canvas.width = target.width;
    canvas.height = target.height;
    const context = canvas.getContext("2d");
    if (!context) throw new ImagePrepError("decode-failed");
    context.drawImage(bitmap, 0, 0, target.width, target.height);
    blob = await canvasToBlob(
      canvas,
      outputType,
      outputType === "image/jpeg" ? 0.82 : undefined,
    );
  } finally {
    releaseCanvas(canvas);
    releaseBitmap(bitmap);
  }

  if (isPreparedImageTooLarge(blob.size)) {
    throw new ImagePrepError("too-large");
  }

  return {
    file: toOutputFile(blob, file.name, outputType),
    convertedFromHeic,
    resized: target.changed,
  };
}
