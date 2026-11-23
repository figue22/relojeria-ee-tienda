import Link from "next/link";

export default function AdminHomePage() {
  return (
    <section className="admin-card">
      <h1>Inicio</h1>
      <p className="admin-muted">
        Sesión de administrador activa. Selecciona una sección para gestionar la
        tienda.
      </p>
      <div className="admin-actions">
        <Link href="/admin/products" className="admin-button admin-link-button">
          Gestionar productos
        </Link>
        <Link href="/admin/orders" className="admin-button admin-button-secondary admin-link-button">
          Gestionar pedidos
        </Link>
      </div>
    </section>
  );
}
