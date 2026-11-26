import { listSiteImages } from "@/lib/admin/site-images";
import { prisma } from "@/lib/db";
import { SiteImagesManager } from "./_components/SiteImagesManager";

export default async function AdminSiteImagesPage() {
  const images = await listSiteImages(prisma);

  return (
    <section className="admin-card admin-form-card" style={{ maxWidth: 1180 }}>
      <div className="admin-page-header">
        <h1>Imágenes del sitio</h1>
      </div>
      <p className="admin-muted">
        Reemplaza las tres imágenes decorativas de la tienda. Si la carga falla,
        se conserva la imagen anterior.
      </p>
      <SiteImagesManager images={images} />
    </section>
  );
}
