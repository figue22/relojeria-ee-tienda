"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import {
  createAdminBrand,
  deleteAdminBrand,
  renameAdminBrand,
} from "@/lib/admin/brands";

export type BrandActionState = {
  ok: boolean;
  message?: string;
  fieldError?: string;
};

function revalidateBrandViews() {
  revalidatePath("/admin/brands");
  revalidatePath("/admin/products");
  revalidatePath("/admin/products/new");
  revalidatePath("/admin/products/[id]/edit", "page");
  revalidatePath("/");
  revalidatePath("/products/[id]", "page");
}

export async function createBrandAction(
  _prev: BrandActionState,
  formData: FormData,
): Promise<BrandActionState> {
  await requireAdmin();
  const result = await createAdminBrand(prisma, formData.get("name"));
  if (!result.ok) return { ok: false, fieldError: result.error };
  revalidateBrandViews();
  return { ok: true, message: "Marca creada correctamente." };
}

export async function renameBrandAction(
  id: string,
  _prev: BrandActionState,
  formData: FormData,
): Promise<BrandActionState> {
  await requireAdmin();
  const result = await renameAdminBrand(prisma, { id, name: formData.get("name") });
  if (!result.ok) return { ok: false, fieldError: result.error };
  revalidateBrandViews();
  return { ok: true, message: "Marca actualizada correctamente." };
}

export async function deleteBrandAction(id: string): Promise<BrandActionState> {
  await requireAdmin();
  const result = await deleteAdminBrand(prisma, id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidateBrandViews();
  return { ok: true, message: "Marca eliminada correctamente." };
}
