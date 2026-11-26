import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth/auth";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import { countPendingPaymentOrders } from "@/lib/admin/orders";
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
  const pendingPaymentCount = await countPendingPaymentOrders(prisma);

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
            <Link href="/admin/brands" className="admin-nav-link">
              Marcas
            </Link>
            <Link href="/admin/orders" className="admin-nav-link">
              Pedidos{pendingPaymentCount > 0 ? ` (${pendingPaymentCount})` : ""}
            </Link>
            <Link href="/admin/accounts" className="admin-nav-link">
              Cuentas
            </Link>
            <Link href="/admin/site-images" className="admin-nav-link">
              Imágenes del sitio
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
