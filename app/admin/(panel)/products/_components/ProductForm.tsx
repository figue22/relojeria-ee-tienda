"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import type { ProductFormState } from "../actions";

type BrandOption = { id: string; name: string };

type InitialData = {
  id?: string;
  name: string;
  description: string;
  price: number;
  brandId: string;
  imageUrl: string;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="admin-button" disabled={pending}>
      {pending ? "Guardando..." : label}
    </button>
  );
}

export function ProductForm({
  action,
  brands,
  mode,
  initialData,
}: {
  action: (
    prevState: ProductFormState,
    formData: FormData,
  ) => Promise<ProductFormState>;
  brands: BrandOption[];
  mode: "create" | "edit";
  initialData?: InitialData;
}) {
  const [state, formAction] = useFormState<ProductFormState, FormData>(
    action,
    {},
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialData?.imageUrl ?? null,
  );
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      setObjectUrl(null);
    }
    if (file) {
      const url = URL.createObjectURL(file);
      setObjectUrl(url);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(initialData?.imageUrl ?? null);
    }
  }

  const errors = state.errors;

  return (
    <form action={formAction} className="admin-form admin-form-grid" encType="multipart/form-data">
      {errors?.form ? (
        <p className="admin-error" role="alert">
          {errors.form}
        </p>
      ) : null}

      <label className="admin-field">
        <span>Nombre</span>
        <input
          name="name"
          type="text"
          required
          defaultValue={initialData?.name ?? ""}
          className="admin-input"
        />
        {errors?.name ? <span className="admin-error">{errors.name}</span> : null}
      </label>

      <label className="admin-field">
        <span>Descripción</span>
        <textarea
          name="description"
          required
          defaultValue={initialData?.description ?? ""}
          className="admin-input admin-textarea"
        />
        {errors?.description ? (
          <span className="admin-error">{errors.description}</span>
        ) : null}
      </label>

      <label className="admin-field">
        <span>Precio (COP, entero mayor a cero)</span>
        <input
          name="price"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          required
          defaultValue={initialData ? initialData.price : ""}
          className="admin-input"
        />
        {errors?.price ? <span className="admin-error">{errors.price}</span> : null}
      </label>

      <label className="admin-field">
        <span>Marca</span>
        <select
          name="brandId"
          required
          defaultValue={initialData?.brandId ?? ""}
          className="admin-input"
        >
          <option value="">Selecciona una marca</option>
          {brands.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </select>
        {errors?.brandId ? (
          <span className="admin-error">{errors.brandId}</span>
        ) : null}
      </label>

      <div className="admin-field">
        <label htmlFor="product-image">
          <span>
            Imagen {mode === "create" ? "(obligatoria)" : "(opcional, conserva la actual si no cambias)"}
          </span>
        </label>
        <input
          id="product-image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={mode === "create"}
          onChange={handleImageChange}
          className="admin-input"
        />
        <p className="admin-help">Formatos permitidos: JPG, PNG o WebP. Tamaño máximo: 5 MB.</p>
        {errors?.image ? <span className="admin-error">{errors.image}</span> : null}
      </div>

      {previewUrl ? (
        <div className="admin-field">
          <span>{mode === "edit" ? "Vista previa / imagen actual" : "Vista previa"}</span>
          <Image
            src={previewUrl}
            alt="Vista previa del producto"
            width={160}
            height={160}
            className="admin-image-preview"
            unoptimized={previewUrl.startsWith("blob:")}
          />
        </div>
      ) : null}

      <div className="admin-actions">
        <SubmitButton label={mode === "create" ? "Crear producto" : "Guardar cambios"} />
        <Link href="/admin/products" className="admin-button admin-button-secondary admin-link-button">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
