"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { usePreparedImageInput } from "@/lib/client/usePreparedImageInput";
import type { SiteImageListItem } from "@/lib/admin/site-images";
import {
  saveSiteImageAction,
  type SiteImageActionState,
} from "../actions";

const initialState: SiteImageActionState = { ok: false };
const MESSAGE_TIMEOUT_MS = 4000;

function SubmitButton({ preparing }: { preparing: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="admin-button admin-link-button"
      disabled={pending || preparing}
    >
      {preparing
        ? "Preparando imagen..."
        : pending
          ? "Subiendo..."
          : "Guardar imagen"}
    </button>
  );
}

function SiteImageForm({ image }: { image: SiteImageListItem }) {
  const [state, formAction] = useFormState(saveSiteImageAction, initialState);
  const [visibleState, setVisibleState] = useState<SiteImageActionState>(initialState);
  const {
    inputProps: fileInputProps,
    previewUrl,
    error: imagePrepError,
    preparing,
  } = usePreparedImageInput({ maxEdge: 2000, initialUrl: image.src });

  useEffect(() => {
    setVisibleState(state);
    if (!state.message && !state.fieldError) return;
    const timeout = setTimeout(() => setVisibleState(initialState), MESSAGE_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [state]);

  return (
    <article className="admin-site-image-card">
      <div className="admin-site-image-preview">
        <Image
          src={previewUrl ?? image.src}
          alt={image.label}
          fill
          sizes="(max-width: 899px) 100vw, 33vw"
          className="admin-site-image-preview-image"
          unoptimized={previewUrl?.startsWith("blob:") ?? false}
        />
      </div>
      <div className="admin-site-image-body">
        <div>
          <h2>{image.label}</h2>
          <p className="admin-help">
            {image.updatedAt
              ? "Ya tiene una imagen cargada desde el panel."
              : "Usa la imagen predeterminada de la tienda."}
          </p>
        </div>
        <form action={formAction} className="admin-form" encType="multipart/form-data">
          <input type="hidden" name="key" value={image.key} />
          <label className="admin-field">
            <span>Archivo de imagen (máximo 4 MB)</span>
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              className="admin-input"
              required
              {...fileInputProps}
            />
          </label>
          <p className="admin-help">
            JPG, PNG, WebP o foto HEIC del iPhone; se convierte automáticamente.
            Máximo 4 MB. Si falla: Ajustes → Cámara → Formatos → Más compatible.
          </p>
          {imagePrepError ? (
            <p className="admin-error" role="alert">{imagePrepError}</p>
          ) : null}
          {visibleState.fieldError ? (
            <p className="admin-error" role="alert">{visibleState.fieldError}</p>
          ) : null}
          {visibleState.ok && visibleState.message ? (
            <p className="admin-success" role="status">{visibleState.message}</p>
          ) : null}
          <div><SubmitButton preparing={preparing} /></div>
        </form>
      </div>
    </article>
  );
}

export function SiteImagesManager({ images }: { images: SiteImageListItem[] }) {
  return (
    <div className="admin-site-images-grid">
      {images.map((image) => (
        <SiteImageForm key={image.key} image={image} />
      ))}
    </div>
  );
}
