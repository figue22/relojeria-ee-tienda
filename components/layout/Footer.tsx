import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-block footer-brand-block">
          <p className="footer-brand">{site.name}</p>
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
