import Image from "next/image";
import { listSiteImages } from "@/lib/admin/site-images";
import { prisma } from "@/lib/db";
import { site } from "@/lib/site";
import { getDefaultSiteImage } from "@/lib/site-images";

export async function Footer() {
  const siteImages = await listSiteImages(prisma);
  const footerImage =
    siteImages.find((image) => image.key === "footerFeature") ??
    getDefaultSiteImage("footerFeature");

  return (
    <footer className="site-footer">
      <div className="footer-feature" aria-hidden="true">
        <Image
          src={footerImage.src}
          alt={footerImage.alt}
          fill
          sizes="100vw"
          className="footer-feature-image"
        />
        <div className="footer-feature-overlay">
          <p className="footer-feature-kicker">Relojería EE</p>
          <p className="footer-feature-text">
            Tiempo, estilo y confianza en cada detalle.
          </p>
        </div>
      </div>
      <div className="footer-inner">
        <div className="footer-block footer-brand-block">
          <p className="footer-brand">
            <Image
              src="/images/logoRelojeriaEE.png"
              alt=""
              width={28}
              height={34}
              className="footer-brand-logo"
            />
            <span>{site.name}</span>
          </p>
          <p>{site.address}</p>
          <p>{site.schedule}</p>
        </div>
        <div className="footer-block footer-contact-block">
          {site.socials.map((social) => (
            <p key={social.label}>
              <span className="footer-label">{social.label}: </span>
              <a href={social.href} target="_blank" rel="noopener noreferrer">
                {social.text}
              </a>
            </p>
          ))}
          <p>
            <span className="footer-label">WhatsApp: </span>
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {site.whatsappDisplay}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
