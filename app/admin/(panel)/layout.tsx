import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/auth";
import { requireAdmin } from "@/lib/auth/require-admin";
import { AdminInactivityGuard } from "./_components/AdminInactivityGuard";

async function logoutAction() {
  "use server";
  await signOut({ redirectTo: "/admin/login" });
}

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();
  if (!session?.user) {
    redirect("/admin/login");
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-header-inner">
          <div>
            <p className="admin-header-title">Panel de administración</p>
            <p className="admin-header-user">{session.user.email}</p>
          </div>
          <nav className="admin-nav" aria-label="Navegación del panel">
            <Link href="/admin" className="admin-nav-link">
              Inicio
            </Link>
            <Link href="/admin/products" className="admin-nav-link">
              Productos
            </Link>
          </nav>
          <form action={logoutAction}>
            <button type="submit" className="admin-button admin-button-secondary">
              Salir
            </button>
          </form>
        </div>
      </header>
      <AdminInactivityGuard />
      <main className="admin-main">{children}</main>
    </div>
  );
}
