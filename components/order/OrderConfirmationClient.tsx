"use client";

import Link from "next/link";
import { formatCOP } from "@/lib/format";
import type { PublicOrderConfirmation } from "@/lib/orders/get-order-confirmation";

type Props = {
  order: PublicOrderConfirmation;
  whatsappHref: string;
  paymentDeadlineLabel: string;
};

export function OrderConfirmationClient({ order, whatsappHref, paymentDeadlineLabel }: Props) {

  const totalLabel = order.shippingCostConfirmed
    ? formatCOP(order.totalAmount)
    : `${formatCOP(order.totalAmount)} + envío por confirmar`;

  return (
    <section className="confirmation-page">
      <h1 className="cart-title">Pedido confirmado</h1>
      <div className="confirmation-card">
        <p className="confirmation-order-id">
          Número de pedido: <strong>{order.orderId}</strong>
        </p>

        {order.canceled ? (
          <p className="field-error" role="status">Este pedido fue cancelado</p>
        ) : (
          <>
            <p className="admin-muted">Tienes hasta las {paymentDeadlineLabel} para completar el pago.</p>

            <ul className="checkout-summary-lines">
              {order.items.map((item, idx) => (
                <li key={`${item.productName}-${idx}`} className="checkout-summary-line">
                  <span>{item.productName} ({item.colorName}) x{item.quantity}</span>
                  <span>{formatCOP(item.unitPrice * item.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="checkout-summary-totals">
              <p className="cart-summary-row">
                <span>Envío</span>
                <span>{order.shippingCostConfirmed ? formatCOP(order.shippingCost) : "Por confirmar"}</span>
              </p>
              <p className="cart-summary-row cart-summary-total">
                <span>Total</span>
                <span>{totalLabel}</span>
              </p>
            </div>

            <div className="confirmation-how">
              <h2 className="checkout-section-title">Cómo sigue</h2>
              <p className="admin-muted">
                Te recomendamos enviar tu pedido por WhatsApp. Es la forma más rápida de que el negocio reciba tu resumen completo y pueda coordinar contigo el pago y la entrega.
              </p>
              <p className="admin-muted">
                El mensaje ya incluye tu número de pedido, productos, total y datos de entrega, así no tienes que escribirlos manualmente.
              </p>
            </div>

            <a href={whatsappHref} className="add-to-cart-button cart-empty-link confirmation-whatsapp-btn">
              Enviar pedido por WhatsApp
            </a>
          </>
        )}

        <Link href="/" className="admin-inline-link">Volver al catálogo</Link>
      </div>
    </section>
  );
}
