"use server";

import { revalidatePath } from "next/cache";
import { saveSiteImage } from "@/lib/admin/site-images";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import { uploadSiteImage } from "@/lib/storage/images";

export type SiteImageActionState = {
  ok: boolean;
  message?: string;
  fieldError?: string;
};

export async function saveSiteImageAction(
  _prev: SiteImageActionState,
  formData: FormData,
): Promise<SiteImageActionState> {
  await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, fieldError: "Selecciona una imagen para subir." };
  }

  const result = await saveSiteImage(
    prisma,
    (value) => uploadSiteImage(value as File),
    { key: formData.get("key"), file },
  );

  if (!result.ok) return { ok: false, fieldError: result.error };

  revalidatePath("/admin/site-images");
  revalidatePath("/", "layout");
  return { ok: true, message: "Imagen actualizada correctamente." };
}
