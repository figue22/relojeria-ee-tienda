import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { canAccessAdmin } from "@/lib/auth/access";

export async function requireAdmin() {
  const session = await auth();
  const result = canAccessAdmin(session, new Date());
  if (!result.allowed) {
    redirect(
      result.reason === "expired"
        ? "/admin/login?reason=expired"
        : "/admin/login",
    );
  }
  return session;
}
