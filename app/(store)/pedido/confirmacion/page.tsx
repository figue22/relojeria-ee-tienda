import { cookies } from "next/headers";
import { OrderConfirmationClient } from "@/components/order/OrderConfirmationClient";
import { getOrderConfirmationBySession } from "@/lib/orders/get-order-confirmation";
import { prisma } from "@/lib/db";
import { ORDER_CONFIRMATION_COOKIE } from "@/lib/orders/confirmation-session";
import Link from "next/link";

export default async function OrderConfirmationPage() {
  const sessionId = cookies().get(ORDER_CONFIRMATION_COOKIE)?.value;
  const order = await getOrderConfirmationBySession(prisma, sessionId, new Date());
  if (!order) {
    return (
      <section className="confirmation-page">
        <h1 className="cart-title">Confirmación no disponible</h1>
        <div className="confirmation-card">
          <p className="admin-muted">No encontramos una confirmación activa en este navegador. Si acabas de crear el pedido, vuelve a finalizar la compra.</p>
          <Link href="/" className="admin-inline-link">Volver al catálogo</Link>
        </div>
      </section>
    );
  }

  const paymentDeadlineLabel = new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Bogota",
  }).format(new Date(order.paymentExpiresAt));

  return (
    <OrderConfirmationClient
      order={order}
      whatsappHref="/pedido/confirmacion/whatsapp"
      paymentDeadlineLabel={paymentDeadlineLabel}
    />
  );
}
