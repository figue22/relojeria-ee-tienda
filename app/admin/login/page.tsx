import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { canAccessAdmin } from "@/lib/auth/access";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/auth/password";
import { LoginForm } from "./LoginForm";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: { callbackUrl?: string; reason?: string };
}) {
  const session = await auth();
  if (canAccessAdmin(session, new Date()).allowed) {
    redirect("/admin");
  }

  const callbackUrl =
    typeof searchParams?.callbackUrl === "string" &&
    searchParams.callbackUrl.startsWith("/admin")
      ? searchParams.callbackUrl
      : "/admin";

  const infoMessage =
    searchParams?.reason === "expired" ? SESSION_EXPIRED_MESSAGE : undefined;

  return (
    <main className="admin-login-page">
      <section className="admin-card">
        <h1>Acceso administrador</h1>
        <p className="admin-muted">
          Ingresa con tu correo y contraseña para administrar la tienda.
        </p>
        <LoginForm callbackUrl={callbackUrl} infoMessage={infoMessage} />
      </section>
    </main>
  );
}
