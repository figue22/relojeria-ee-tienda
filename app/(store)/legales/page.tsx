import Link from "next/link";
import { LEGAL_SECTIONS, LEGAL_UPDATED_ON } from "@/lib/legal-content";

export default function LegalesPage() {
  return (
    <section className="cart-page">
      <h1 className="cart-title">Garantía y legales</h1>
      <p className="admin-muted">Última actualización: {LEGAL_UPDATED_ON}</p>
      <nav className="legal-index" aria-label="Secciones legales">
        {LEGAL_SECTIONS.map((section) => (
          <a key={section.id} href={`#${section.id}`} className="admin-inline-link">
            {section.title}
          </a>
        ))}
      </nav>
      <div className="legal-layout">
        {LEGAL_SECTIONS.map((section) => (
          <section key={section.id} id={section.id} className="legal-section">
            <h2>{section.title}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
      <p>
        <Link href="/" className="admin-inline-link">
          Volver al catálogo
        </Link>
      </p>
    </section>
  );
}
