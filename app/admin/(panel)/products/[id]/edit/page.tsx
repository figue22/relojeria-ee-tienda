import Link from "next/link";
import { getAdminProductById, listBrandsForSelect } from "@/lib/admin/products";
import { updateProductAction } from "../../actions";
import { ProductForm } from "../../_components/ProductForm";

export default async function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  const [product, brands] = await Promise.all([
    getAdminProductById(params.id),
    listBrandsForSelect(),
  ]);

  if (!product) {
    return (
      <section className="admin-card admin-form-card">
        <h1>Editar producto</h1>
        <p className="admin-error" role="alert">
          El producto no se encontró.
        </p>
        <Link href="/admin/products" className="admin-inline-link">
          Volver al listado
        </Link>
      </section>
    );
  }

  const action = updateProductAction.bind(null, product.id);

  return (
    <section className="admin-card admin-form-card">
      <div className="admin-page-header">
        <h1>Editar producto</h1>
        <Link href="/admin/products" className="admin-inline-link">
          Volver al listado
        </Link>
      </div>
      <ProductForm
        action={action}
        brands={brands}
        mode="edit"
        initialData={product}
      />
    </section>
  );
}
