"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { navLinks, site } from "@/lib/site";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { count } = useCart();

  return (
    <header className="site-header">
      <div className="header-inner">
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="site-nav"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <Link href="/" className="brand" onClick={() => setMenuOpen(false)}>
          <Image
            src="/images/logoRelojeriaEE.png"
            alt=""
            width={36}
            height={44}
            className="brand-logo"
            priority
          />
          <span>{site.name}</span>
        </Link>

        <nav
          id="site-nav"
          className={`site-nav${menuOpen ? " open" : ""}`}
          aria-label="Navegación principal"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Link
          href="/carrito"
          className="cart-link"
          aria-label={count > 0 ? `Carrito, ${count} unidades` : "Carrito"}
        >
          <svg
            aria-hidden="true"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H9a2 2 0 0 1-2-1.6L5.2 3.5A1 1 0 0 0 4.2 3H2"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="9" cy="20" r="1.5" fill="currentColor" />
            <circle cx="17" cy="20" r="1.5" fill="currentColor" />
          </svg>
          <span className="cart-text">Carrito</span>
          {count > 0 ? <span className="cart-count">{count}</span> : null}
        </Link>
      </div>
    </header>
  );
}
