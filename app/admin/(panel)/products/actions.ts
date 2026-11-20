"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-admin";
import { validateProductInput } from "@/lib/admin/product-validation";
import { validateProductImage } from "@/lib/admin/product-image";
import {
  validateColorEntries,
  type ColorEntryInput,
} from "@/lib/admin/color-validation";
import { uploadProductImage } from "@/lib/storage/images";
import {
  createProduct,
  updateProductWithColors,
  getAdminProductById,
  setProductActive,
  updateProductColorStock,
  ColorInOrdersError,
  type ColorInputData,
} from "@/lib/admin/products";

export type ProductFormState = {
  errors?: {
    name?: string;
    description?: string;
    price?: string;
    brandId?: string;
    image?: string;
    colors?: string;
    form?: string;
  };
  success?: boolean;
  message?: string;
};

function getImageFile(formData: FormData): File | null {
  const value = formData.get("image");
  if (value instanceof File && value.size > 0 && value.name) {
    return value;
  }
  return null;
}

function parseActive(formData: FormData, fallback = true): boolean {
  const values = formData.getAll("active").map(String);
  if (values.length === 0) return fallback;
  if (values.includes("on") || values.includes("true") || values.includes("1")) {
    return true;
  }
  if (values.includes("false") || values.includes("0") || values.includes("off")) {
    return false;
  }
  return fallback;
}

function parseColors(formData: FormData): ColorEntryInput[] | null {
  const raw = formData.get("colors");
  if (typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ColorEntryInput[]) : null;
  } catch {
    return null;
  }
}

function revalidateProductViews() {
  revalidatePath("/");
  revalidatePath("/admin/products");
}

async function ensureBrandExists(brandId: string): Promise<boolean> {
  const brand = await prisma.brand.findUnique({
    where: { id: brandId },
    select: { id: true },
  });
  return !!brand;
}

export async function createProductAction(
  _prevState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const active = parseActive(formData);
  const input = {
    name: formData.get("name"),
    description: formData.get("description"),
    price: formData.get("price"),
    brandId: formData.get("brandId"),
  };

  const validated = validateProductInput(input);
  const imageFile = formData.get("image");
  const imageMeta =
    imageFile instanceof File
      ? { name: imageFile.name, type: imageFile.type, size: imageFile.size }
      : null;
  const imageValidation = validateProductImage(imageMeta, { required: true });
  const parsedColors = parseColors(formData);
  const colorsValidation =
    parsedColors !== null
      ? validateColorEntries(parsedColors, { requireAtLeastOne: active })
      : null;

  const errors: NonNullable<ProductFormState["errors"]> = {};
  if (!validated.ok) {
    Object.assign(errors, validated.errors);
  }
  if (!imageValidation.ok) {
    errors.image = imageValidation.error;
  }
  if (parsedColors === null) {
    errors.colors = "Debes agregar al menos un color.";
  } else if (colorsValidation && !colorsValidation.ok) {
    errors.colors =
      colorsValidation.errors.form ||
      colorsValidation.errors.items?.find((e) => e?.name || e?.stock)?.name ||
      colorsValidation.errors.items?.find((e) => e?.name || e?.stock)?.stock ||
      "Revisa los colores del producto.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }
  if (!validated.ok) return { errors };

  const brandExists = await ensureBrandExists(validated.data.brandId);
  if (!brandExists) {
    return { errors: { brandId: "La marca seleccionada no es válida." } };
  }

  if (!(imageFile instanceof File)) {
    return { errors: { image: "La imagen del producto es obligatoria." } };
  }

  const colorData: ColorInputData[] = colorsValidation?.ok
    ? colorsValidation.data.map((c) => ({ name: c.name, stock: c.stock }))
    : [];

  try {
    const imageUrl = await uploadProductImage(imageFile);
    await createProduct({ ...validated.data, imageUrl, active, colors: colorData });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { errors: { colors: "Ya existe un color con ese nombre en este producto." } };
    }
    return { errors: { form: "No se pudo guardar el producto. Intenta nuevamente." } };
  }

  revalidateProductViews();
  redirect("/admin/products?success=created");
}

export async function updateProductAction(
  id: string,
  _prevState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const existing = await getAdminProductById(id);
  if (!existing) {
    return { errors: { form: "El producto no se encontró." } };
  }

  const active = parseActive(formData, existing.active);
  const input = {
    name: formData.get("name"),
    description: formData.get("description"),
    price: formData.get("price"),
    brandId: formData.get("brandId"),
  };

  const validated = validateProductInput(input);
  const newImageFile = getImageFile(formData);
  const imageValidation = validateProductImage(
    newImageFile
      ? {
          name: newImageFile.name,
          type: newImageFile.type,
          size: newImageFile.size,
        }
      : null,
    { required: false },
  );
  const parsedColors = parseColors(formData);
  const colorsValidation =
    parsedColors !== null
      ? validateColorEntries(parsedColors, { requireAtLeastOne: active })
      : null;

  const errors: NonNullable<ProductFormState["errors"]> = {};
  if (!validated.ok) {
    Object.assign(errors, validated.errors);
  }
  if (!imageValidation.ok) {
    errors.image = imageValidation.error;
  }
  if (parsedColors === null) {
    errors.colors = "Debes agregar al menos un color.";
  } else if (colorsValidation && !colorsValidation.ok) {
    errors.colors =
      colorsValidation.errors.form ||
      colorsValidation.errors.items?.find((e) => e?.name || e?.stock)?.name ||
      colorsValidation.errors.items?.find((e) => e?.name || e?.stock)?.stock ||
      "Revisa los colores del producto.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }
  if (!validated.ok) return { errors };

  const brandExists = await ensureBrandExists(validated.data.brandId);
  if (!brandExists) {
    return { errors: { brandId: "La marca seleccionada no es válida." } };
  }

  const colorData: ColorInputData[] =
    colorsValidation && colorsValidation.ok
      ? colorsValidation.data.map((c) => ({
          ...(c.id ? { id: c.id } : {}),
          name: c.name,
          stock: c.stock,
        }))
      : existing.colors.map((c) => ({ id: c.id, name: c.name, stock: c.stock }));

  try {
    let imageUrl: string | undefined;
    if (newImageFile) {
      imageUrl = await uploadProductImage(newImageFile);
    }
    await updateProductWithColors(id, { ...validated.data, imageUrl, active, colors: colorData });
  } catch (error) {
    if (error instanceof ColorInOrdersError) {
      return { errors: { colors: error.message } };
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { errors: { colors: "Ya existe un color con ese nombre en este producto." } };
    }
    return { errors: { form: "No se pudo guardar el producto. Intenta nuevamente." } };
  }

  revalidateProductViews();
  redirect("/admin/products?success=updated");
}

export async function deactivateProductAction(productId: string): Promise<void> {
  await requireAdmin();
  await setProductActive(productId, false);
  revalidateProductViews();
  revalidatePath(`/products/${productId}`);
}

export async function activateProductAction(productId: string): Promise<void> {
  await requireAdmin();
  try {
    await setProductActive(productId, true);
  } catch {
    return;
  }
  revalidateProductViews();
  revalidatePath(`/products/${productId}`);
}

export async function updateColorStockAction(
  colorId: string,
  stock: number,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!Number.isInteger(stock) || stock < 0) {
    return { ok: false, error: "El stock debe ser un entero mayor o igual a 0." };
  }
  const updated = await updateProductColorStock(colorId, stock);
  if (!updated) return { ok: false, error: "No se encontró el color." };
  revalidateProductViews();
  return { ok: true };
}
