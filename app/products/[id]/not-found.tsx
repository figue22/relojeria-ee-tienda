import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="product-not-found" role="status">
      <h1>Producto no encontrado</h1>
      <p>El producto que buscas no existe o no está disponible.</p>
      <Link href="/" className="admin-inline-link">
        Volver al catálogo
      </Link>
    </div>
  );
}
