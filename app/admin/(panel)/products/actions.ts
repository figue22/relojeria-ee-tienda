"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-admin";
import { validateProductInput } from "@/lib/admin/product-validation";
import { validateProductImage } from "@/lib/admin/product-image";
import { uploadProductImage } from "@/lib/storage/images";
import {
  createProduct,
  updateProduct,
  getAdminProductById,
} from "@/lib/admin/products";

export type ProductFormState = {
  errors?: {
    name?: string;
    description?: string;
    price?: string;
    brandId?: string;
    image?: string;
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

  const errors: NonNullable<ProductFormState["errors"]> = {};
  if (!validated.ok) {
    Object.assign(errors, validated.errors);
  }
  if (!imageValidation.ok) {
    errors.image = imageValidation.error;
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  if (!validated.ok) {
    return { errors };
  }

  const brandExists = await ensureBrandExists(validated.data.brandId);
  if (!brandExists) {
    return { errors: { brandId: "La marca seleccionada no es válida." } };
  }

  if (!(imageFile instanceof File)) {
    return { errors: { image: "La imagen del producto es obligatoria." } };
  }

  try {
    const imageUrl = await uploadProductImage(imageFile);
    await createProduct({ ...validated.data, imageUrl });
  } catch {
    return {
      errors: {
        form: "No se pudo guardar el producto. Intenta nuevamente.",
      },
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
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

  const errors: NonNullable<ProductFormState["errors"]> = {};
  if (!validated.ok) {
    Object.assign(errors, validated.errors);
  }
  if (!imageValidation.ok) {
    errors.image = imageValidation.error;
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  if (!validated.ok) {
    return { errors };
  }

  const brandExists = await ensureBrandExists(validated.data.brandId);
  if (!brandExists) {
    return { errors: { brandId: "La marca seleccionada no es válida." } };
  }

  try {
    let imageUrl: string | undefined;
    if (newImageFile) {
      imageUrl = await uploadProductImage(newImageFile);
    }
    await updateProduct(id, { ...validated.data, imageUrl });
  } catch {
    return {
      errors: {
        form: "No se pudo guardar el producto. Intenta nuevamente.",
      },
    };
  }

  revalidatePath("/");
  revalidatePath("/admin/products");
  redirect("/admin/products?success=updated");
}
