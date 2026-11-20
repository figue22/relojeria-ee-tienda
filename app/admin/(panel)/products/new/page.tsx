import Link from "next/link";
import { listBrandsForSelect } from "@/lib/admin/products";
import { createProductAction } from "../actions";
import { ProductForm } from "../_components/ProductForm";

export default async function NewProductPage() {
  const brands = await listBrandsForSelect();

  return (
    <section className="admin-card admin-form-card">
      <div className="admin-page-header">
        <h1>Nuevo producto</h1>
        <Link href="/admin/products" className="admin-inline-link">
          Volver al listado
        </Link>
      </div>
      <ProductForm action={createProductAction} brands={brands} mode="create" />
    </section>
  );
}
