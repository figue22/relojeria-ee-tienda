"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import { createAdminAccount } from "@/lib/admin/admins";

export type AdminAccountActionState = {
  ok: boolean;
  message?: string;
  fieldError?: string;
};

export async function createAdminAccountAction(
  _prev: AdminAccountActionState,
  formData: FormData,
): Promise<AdminAccountActionState> {
  await requireAdmin();

  const result = await createAdminAccount(prisma, {
    email: formData.get("email"),
    password: formData.get("password"),
    name: formData.get("name"),
  });

  if (!result.ok) return { ok: false, fieldError: result.error };

  revalidatePath("/admin/accounts");
  return { ok: true, message: "Cuenta creada correctamente." };
}
