"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import type { SiteImageListItem } from "@/lib/admin/site-images";
import {
  saveSiteImageAction,
  type SiteImageActionState,
} from "../actions";

const initialState: SiteImageActionState = { ok: false };
const MESSAGE_TIMEOUT_MS = 4000;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="admin-button admin-link-button" disabled={pending}>
      {pending ? "Subiendo..." : "Guardar imagen"}
    </button>
  );
}

function SiteImageForm({ image }: { image: SiteImageListItem }) {
  const [state, formAction] = useFormState(saveSiteImageAction, initialState);
  const [visibleState, setVisibleState] = useState<SiteImageActionState>(initialState);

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
          src={image.src}
          alt={image.label}
          fill
          sizes="(max-width: 899px) 100vw, 33vw"
          className="admin-site-image-preview-image"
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
            <span>Archivo JPG, PNG o WebP (máximo 5 MB)</span>
            <input
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="admin-input"
              required
            />
          </label>
          {visibleState.fieldError ? (
            <p className="admin-error" role="alert">{visibleState.fieldError}</p>
          ) : null}
          {visibleState.ok && visibleState.message ? (
            <p className="admin-success" role="status">{visibleState.message}</p>
          ) : null}
          <div><SubmitButton /></div>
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
