import Image from "next/image";
import Link from "next/link";
import { ABOUT_DELIVERY_ITEMS, ABOUT_WHATSAPP_URL } from "@/lib/about-content";
import { listSiteImages } from "@/lib/admin/site-images";
import { prisma } from "@/lib/db";
import { site } from "@/lib/site";
import { getDefaultSiteImage } from "@/lib/site-images";

export default async function QuienesSomosPage() {
  const siteImages = await listSiteImages(prisma);
  const aboutHero =
    siteImages.find((image) => image.key === "aboutHero") ??
    getDefaultSiteImage("aboutHero");

  return (
    <section className="about-page">
      <h1 className="about-title">Quiénes somos</h1>
      <div className="about-hero">
        <Image
          src={aboutHero.src}
          alt={aboutHero.alt}
          fill
          priority
          sizes="(max-width: 720px) 100vw, 900px"
          className="about-hero-image"
        />
      </div>
      <div className="about-intro">
        <h2>{site.name}</h2>
        {site.presentation.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="about-grid">
        <section className="about-card">
          <h2>Visítanos</h2>
          <div className="about-contact-grid">
            <p>
              <strong>Dirección:</strong> {site.address}
            </p>
            <p>
              <strong>Horario:</strong> {site.schedule}
            </p>
            <p>
              <strong>WhatsApp:</strong>{" "}
              <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer">
                {site.whatsappDisplay}
              </a>
            </p>
            {site.socials.map((social) => (
              <p key={social.label}>
                <strong>{social.label}:</strong>{" "}
                <a href={social.href} target="_blank" rel="noopener noreferrer">
                  {social.text}
                </a>
              </p>
            ))}
          </div>
        </section>
        <section className="about-card">
          <h2>Cómo recibes tu pedido</h2>
          <div className="about-delivery-list">
            {ABOUT_DELIVERY_ITEMS.map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="about-actions">
        <a
          href={ABOUT_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="add-to-cart-button about-button"
        >
          Escribir por WhatsApp
        </a>
        <Link href="/" className="admin-inline-link">
          Ver catálogo
        </Link>
      </div>
    </section>
  );
}
