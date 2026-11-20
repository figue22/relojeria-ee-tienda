import Image from "next/image";
import Link from "next/link";
import { listAdminProducts } from "@/lib/admin/products";
import { formatCOP } from "@/lib/format";
import { ProductVisibilityActions } from "./_components/ProductVisibilityActions";

type SearchParams = {
  q?: string;
  page?: string;
  success?: string;
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const q = typeof searchParams?.q === "string" ? searchParams.q : "";
  const pageNum =
    typeof searchParams?.page === "string" ? Number(searchParams.page) : 1;
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;

  const result = await listAdminProducts({ q, page });

  const successMessage =
    searchParams?.success === "created"
      ? "Producto creado correctamente."
      : searchParams?.success === "updated"
        ? "Cambios guardados correctamente."
        : null;

  const makePageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (targetPage > 1) params.set("page", String(targetPage));
    const qs = params.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };

  return (
    <section className="admin-card admin-form-card">
      <div className="admin-page-header">
        <h1>Productos</h1>
        <Link href="/admin/products/new" className="admin-button admin-link-button">
          Nuevo producto
        </Link>
      </div>

      {successMessage ? (
        <p className="admin-success" role="status">
          {successMessage}
        </p>
      ) : null}

      <div className="admin-toolbar">
        <form action="/admin/products" method="get">
          <label className="admin-field" style={{ flex: 1, margin: 0 }}>
            <span className="sr-only" style={{ position: "absolute", left: -9999 }}>
              Buscar productos
            </span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Buscar por nombre o marca"
              className="admin-input admin-search-input"
              aria-label="Buscar por nombre o marca"
            />
          </label>
          <button type="submit" className="admin-button admin-button-secondary" style={{ width: "auto" }}>
            Buscar
          </button>
          {q.trim() ? (
            <Link href="/admin/products" className="admin-inline-link">
              Limpiar
            </Link>
          ) : null}
        </form>
      </div>

      {result.items.length === 0 ? (
        <p className="admin-muted">
          {q.trim()
            ? "No se encontraron productos para la búsqueda."
            : "No hay productos registrados."}
        </p>
      ) : (
        <>
          <div className="admin-table-wrap admin-table-desktop">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Foto</th>
                  <th>Nombre</th>
                  <th>Marca</th>
                  <th>Precio</th>
                  <th>Stock total</th>
                  <th>Colores</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <Image
                        src={product.imageUrl}
                        alt={product.name}
                        width={52}
                        height={52}
                        className="admin-thumb"
                      />
                    </td>
                    <td>{product.name}</td>
                    <td>{product.brandName}</td>
                    <td>{formatCOP(product.price)}</td>
                    <td>{product.stockTotal}</td>
                    <td className="admin-colors-summary">
                      {product.colors.length > 0
                        ? product.colors
                            .map((c) => `${c.name} (${c.stock})`)
                            .join(", ")
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={
                          product.active
                            ? "admin-status admin-status-active"
                            : "admin-status admin-status-inactive"
                        }
                      >
                        {product.active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="admin-inline-link"
                        >
                          Editar
                        </Link>
                        <ProductVisibilityActions
                          productId={product.id}
                          productName={product.name}
                          active={product.active}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="admin-product-cards">
            {result.items.map((product) => (
              <article key={product.id} className="admin-product-card">
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  width={64}
                  height={64}
                  className="admin-thumb"
                />
                <div className="admin-product-card-body">
                  <strong>{product.name}</strong>
                  <span className="admin-muted">{product.brandName}</span>
                  <span>{formatCOP(product.price)}</span>
                  <span>Stock total: {product.stockTotal}</span>
                  <span className="admin-muted">
                    Colores:{" "}
                    {product.colors.length > 0
                      ? product.colors
                          .map((c) => `${c.name} (${c.stock})`)
                          .join(", ")
                      : "—"}
                  </span>
                  <span
                    className={
                      product.active
                        ? "admin-status admin-status-active"
                        : "admin-status admin-status-inactive"
                    }
                  >
                    {product.active ? "Activo" : "Inactivo"}
                  </span>
                  <div className="admin-row-actions">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="admin-inline-link"
                    >
                      Editar
                    </Link>
                    <ProductVisibilityActions
                      productId={product.id}
                      productName={product.name}
                      active={product.active}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="admin-pagination">
            {result.page > 1 ? (
              <Link
                href={makePageHref(result.page - 1)}
                className="admin-button admin-button-secondary admin-link-button"
              >
                Anterior
              </Link>
            ) : null}
            <span className="admin-muted">
              Página {result.page} de {result.totalPages} ({result.total} productos)
            </span>
            {result.page < result.totalPages ? (
              <Link
                href={makePageHref(result.page + 1)}
                className="admin-button admin-button-secondary admin-link-button"
              >
                Siguiente
              </Link>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
