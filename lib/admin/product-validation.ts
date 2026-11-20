export type ProductInput = {
  name?: unknown;
  description?: unknown;
  price?: unknown;
  brandId?: unknown;
};

export type ValidProductData = {
  name: string;
  description: string;
  price: number;
  brandId: string;
};

export type ProductValidationErrors = {
  name?: string;
  description?: string;
  price?: string;
  brandId?: string;
};

export type ProductValidationResult =
  | { ok: true; data: ValidProductData }
  | { ok: false; errors: ProductValidationErrors };

export function validateProductInput(
  input: ProductInput = {},
): ProductValidationResult {
  const errors: ProductValidationErrors = {};

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const brandId =
    typeof input.brandId === "string" ? input.brandId.trim() : "";

  if (!name) {
    errors.name = "El nombre es obligatorio.";
  }
  if (!description) {
    errors.description = "La descripción es obligatoria.";
  }
  if (!brandId) {
    errors.brandId = "Debes seleccionar una marca.";
  }

  let priceValue: number | null = null;
  const rawPrice = input.price;

  if (rawPrice === null || rawPrice === undefined) {
    errors.price = "El precio es obligatorio.";
  } else {
    const priceStr =
      typeof rawPrice === "string" ? rawPrice.trim() : rawPrice;
    if (priceStr === "") {
      errors.price = "El precio es obligatorio.";
    } else {
      const n =
        typeof priceStr === "number"
          ? priceStr
          : typeof priceStr === "string"
            ? Number(priceStr)
            : NaN;

      if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
        errors.price =
          "El precio debe ser un número entero mayor a cero en pesos colombianos (COP).";
      } else {
        priceValue = n;
      }
    }
  }

  if (Object.keys(errors).length > 0 || priceValue === null) {
    if (!errors.price && priceValue === null) {
      errors.price = "El precio es obligatorio.";
    }
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: { name, description, price: priceValue, brandId },
  };
}
