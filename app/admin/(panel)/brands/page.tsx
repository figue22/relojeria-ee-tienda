import { listAdminBrands } from "@/lib/admin/brands";
import { prisma } from "@/lib/db";
import { BrandsManager } from "./_components/BrandsManager";

export default async function AdminBrandsPage() {
  const brands = await listAdminBrands(prisma);
  return (
    <section className="admin-card admin-form-card">
      <div className="admin-page-header">
        <h1>Marcas</h1>
      </div>
      <p className="admin-muted">Gestiona las marcas del catálogo. Las marcas con productos no se pueden eliminar.</p>
      <BrandsManager brands={brands} />
    </section>
  );
}
