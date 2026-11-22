"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

type Props = {
  orderId: string;
  whatsappUrl: string | null;
};

export function OrderConfirmationClient({ orderId, whatsappUrl }: Props) {
  const openedRef = useRef(false);

  useEffect(() => {
    if (openedRef.current) return;
    let url: string | null = null;
    try {
      const stored = sessionStorage.getItem(`relojeria-ee-last-whatsapp:${orderId}`);
      if (stored) {
        url = stored;
        sessionStorage.removeItem(`relojeria-ee-last-whatsapp:${orderId}`);
      }
    } catch {
      // ignore
    }
    if (url) {
      openedRef.current = true;
      window.location.assign(url);
    }
  }, [orderId]);

  const href = whatsappUrl ?? undefined;

  return (
    <section className="confirmation-page">
      <h1 className="cart-title">Pedido confirmado</h1>
      <div className="confirmation-card">
        <p>Tu pedido fue registrado correctamente.</p>
        <p className="confirmation-order-id">
          Número de pedido: <strong>{orderId}</strong>
        </p>
        <p className="admin-muted">
          Envía el mensaje por WhatsApp para coordinar el pago y la entrega con el negocio.
        </p>
        {href ? (
          <a href={href} className="add-to-cart-button cart-empty-link confirmation-whatsapp-btn">
            Enviar por WhatsApp
          </a>
        ) : (
          <p className="field-error">No se pudo preparar el enlace de WhatsApp. Contacta al negocio.</p>
        )}
        <Link href="/" className="admin-inline-link">
          Volver al catálogo
        </Link>
      </div>
    </section>
  );
}