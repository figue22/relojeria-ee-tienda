"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { signIn } from "@/lib/auth/auth";
import { getLockoutState } from "@/lib/auth/lockout";
import { GENERIC_LOGIN_ERROR, LOGIN_LOCKED_ERROR } from "@/lib/auth/password";

export async function authenticate(
  _prevState: string | undefined,
  formData: FormData,
) {
  const redirectTo =
    typeof formData.get("callbackUrl") === "string" &&
    (formData.get("callbackUrl") as string).startsWith("/admin")
      ? (formData.get("callbackUrl") as string)
      : "/admin";

  const email =
    typeof formData.get("email") === "string"
      ? (formData.get("email") as string).trim().toLowerCase()
      : "";
  const password =
    typeof formData.get("password") === "string"
      ? (formData.get("password") as string)
      : "";

  if (!email || !password) {
    return GENERIC_LOGIN_ERROR;
  }

  const now = new Date();
  const admin = await prisma.admin.findUnique({ where: { email } });
  if (admin) {
    const lockState = getLockoutState(now, {
      failedAttempts: admin.failedLoginAttempts,
      lockoutUntil: admin.lockoutUntil,
    });
    if (lockState.locked) {
      return LOGIN_LOCKED_ERROR;
    }
  }

  try {
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (!result || result.error) {
      const currentAdmin = await prisma.admin.findUnique({ where: { email } });
      if (currentAdmin) {
        const lockState = getLockoutState(new Date(), {
          failedAttempts: currentAdmin.failedLoginAttempts,
          lockoutUntil: currentAdmin.lockoutUntil,
        });
        if (lockState.locked) {
          return LOGIN_LOCKED_ERROR;
        }
      }
      return GENERIC_LOGIN_ERROR;
    }
  } catch (error) {
    if (error instanceof AuthError) {
      const currentAdmin = await prisma.admin.findUnique({ where: { email } });
      if (currentAdmin) {
        const lockState = getLockoutState(new Date(), {
          failedAttempts: currentAdmin.failedLoginAttempts,
          lockoutUntil: currentAdmin.lockoutUntil,
        });
        if (lockState.locked) {
          return LOGIN_LOCKED_ERROR;
        }
      }
      return GENERIC_LOGIN_ERROR;
    }
    throw error;
  }

  redirect(redirectTo);
}
