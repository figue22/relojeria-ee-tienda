import { listAdminAccounts } from "@/lib/admin/admins";
import { prisma } from "@/lib/db";
import { AdminAccountsManager } from "./_components/AdminAccountsManager";

export default async function AdminAccountsPage() {
  const accounts = await listAdminAccounts(prisma);

  return (
    <section className="admin-card admin-form-card" style={{ maxWidth: 960 }}>
      <div className="admin-page-header">
        <h1>Cuentas de administrador</h1>
      </div>
      <p className="admin-muted">Crea accesos para las personas que administrarán la tienda. Las contraseñas nunca se muestran en esta lista.</p>
      <AdminAccountsManager accounts={accounts} />
    </section>
  );
}
