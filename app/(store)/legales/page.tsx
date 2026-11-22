import Link from "next/link";

export default function LegalesPage() {
  return (
    <section className="cart-page">
      <h1 className="cart-title">Garantía y legales</h1>
      <div className="admin-card" style={{ maxWidth: "720px" }}>
        <p>
          Los textos legales definitivos (garantía, términos y política de tratamiento de datos
          personales) se publicarán aquí. Esta página es provisional mientras se completa el
          contenido legal.
        </p>
        <p>
          <Link href="/" className="admin-inline-link">
            Volver al catálogo
          </Link>
        </p>
      </div>
    </section>
  );
}