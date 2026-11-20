"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import type { ProductFormState } from "../actions";

type BrandOption = { id: string; name: string };

type ColorRow = {
  key: string;
  id?: string;
  name: string;
  stock: string;
  hasOrders?: boolean;
};

type InitialData = {
  id?: string;
  name: string;
  description: string;
  price: number;
  brandId: string;
  imageUrl: string;
  active: boolean;
  colors: { id: string; name: string; stock: number; hasOrders?: boolean }[];
};

let keySeq = 0;
function newRow(c?: { id?: string; name?: string; stock?: number | string; hasOrders?: boolean }): ColorRow {
  keySeq += 1;
  return {
    key: `c${keySeq}_${Math.random().toString(36).slice(2, 6)}`,
    id: c?.id,
    name: c?.name ?? "",
    stock: c?.stock !== undefined && c?.stock !== null ? String(c.stock) : "0",
    hasOrders: c?.hasOrders,
  };
}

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
  const [colors, setColors] = useState<ColorRow[]>(() =>
    initialData?.colors && initialData.colors.length > 0
      ? initialData.colors.map((c) => newRow(c))
      : [newRow({ name: "", stock: 0 })],
  );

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

  function updateColor(key: string, field: "name" | "stock", value: string) {
    setColors((prev) =>
      prev.map((c) => (c.key === key ? { ...c, [field]: value } : c)),
    );
  }

  function addColor() {
    setColors((prev) => [...prev, newRow({ name: "", stock: 0 })]);
  }

  function removeColor(key: string) {
    setColors((prev) => prev.filter((c) => c.key !== key));
  }

  const errors = state.errors;
  const colorsPayload = JSON.stringify(
    colors.map((c) => ({
      ...(c.id ? { id: c.id } : {}),
      name: c.name,
      stock:
        c.stock === ""
          ? ""
          : /^-?\d+$/.test(c.stock.trim())
            ? Number(c.stock)
            : c.stock,
    })),
  );

  return (
    <form
      action={formAction}
      className="admin-form admin-form-grid"
      encType="multipart/form-data"
    >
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

      <fieldset className="admin-fieldset">
        <legend>Colores y stock</legend>
        <p className="admin-help">
          Cada color tiene nombre y stock (entero mayor o igual a 0). Un
          producto activo debe tener al menos un color.
        </p>
        {errors?.colors ? (
          <p className="admin-error" role="alert">
            {errors.colors}
          </p>
        ) : null}
        <div className="admin-colors-list">
          {colors.map((color, index) => (
            <div key={color.key} className="admin-color-row">
              <label className="admin-field admin-color-name">
                <span>Nombre del color</span>
                <input
                  className="admin-input"
                  value={color.name}
                  onChange={(e) => updateColor(color.key, "name", e.target.value)}
                  placeholder="Ej. Negro"
                />
              </label>
              <label className="admin-field admin-color-stock">
                <span>Stock</span>
                <input
                  className="admin-input"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={color.stock}
                  onChange={(e) => updateColor(color.key, "stock", e.target.value)}
                />
              </label>
              <div className="admin-color-actions">
                <button
                  type="button"
                  className="admin-button admin-button-secondary"
                  onClick={() => removeColor(color.key)}
                  disabled={!!color.hasOrders}
                  aria-label={`Quitar color ${color.name || index + 1}`}
                >
                  Quitar
                </button>
                {color.hasOrders ? (
                  <span className="admin-help">
                    Este color ya tiene pedidos asociados y no se puede quitar.
                    Solo puedes dejar su stock en 0.
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="admin-button admin-button-secondary"
          onClick={addColor}
        >
          Agregar color
        </button>
        <input type="hidden" name="colors" value={colorsPayload} />
      </fieldset>

      <div className="admin-checkbox-field">
        <input type="hidden" name="active" value="false" />
        <label className="admin-checkbox-label">
          <input
            type="checkbox"
            name="active"
            value="on"
            defaultChecked={initialData?.active ?? true}
          />
          <span>Visible en la tienda</span>
        </label>
      </div>

      <div className="admin-field">
        <label htmlFor="product-image">
          <span>
            Imagen{" "}
            {mode === "create"
              ? "(obligatoria)"
              : "(opcional, conserva la actual si no cambias)"}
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
        <p className="admin-help">
          Formatos permitidos: JPG, PNG o WebP. Tamaño máximo: 5 MB.
        </p>
        {errors?.image ? <span className="admin-error">{errors.image}</span> : null}
      </div>

      {previewUrl ? (
        <div className="admin-field">
          <span>
            {mode === "edit" ? "Vista previa / imagen actual" : "Vista previa"}
          </span>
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
        <SubmitButton
          label={mode === "create" ? "Crear producto" : "Guardar cambios"}
        />
        <Link
          href="/admin/products"
          className="admin-button admin-button-secondary admin-link-button"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
