import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import { formatCOP } from "@/lib/format";
import {
  ORDER_STATUS_LABELS,
  getAdminOrderDetail,
  getAllowedNextStatus,
  isOrderPaymentExpired,
} from "@/lib/admin/orders";
import { buildShippingWhatsAppUrlForOrder } from "@/lib/whatsapp/shipping-message";
import { OrderStatusActions } from "../_components/OrderStatusActions";

function formatDate(date: Date | null) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(date);
}

function deliveryLabel(method: string) {
  if (method === "STORE_PICKUP") return "Recoger en local";
  if (method === "LOCAL_DELIVERY") return "Domicilio local";
  return "Interrapidísimo";
}

function buildWhatsAppHref(phone: string) {
  const digits = String(phone).replace(/\D+/g, "");
  const normalized = digits.startsWith("57") ? digits : digits.length === 10 ? `57${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const order = await getAdminOrderDetail(prisma, params.id);
  if (!order) notFound();
  const now = new Date();
  const expired = order.status === "PENDING_PAYMENT" && isOrderPaymentExpired(order.paymentExpiresAt, now);
  const nextStatus = getAllowedNextStatus(order.status);
  const shippingWhatsappUrl = buildShippingWhatsAppUrlForOrder({
    status: order.status,
    orderId: order.id,
    customerPhone: order.customerPhone,
    deliveryMethod: order.deliveryMethod,
    customerCity: order.customerCity,
    customerDepartment: order.customerDepartment,
    shippingGuide: order.shippingGuide,
  });
  const timeline = [
    { label: "Creado", date: order.createdAt },
    { label: "Pagado", date: order.paidAt },
    { label: "En preparación", date: order.inPreparationAt },
    { label: "Enviado", date: order.shippedAt },
    { label: "Entregado", date: order.deliveredAt },
    { label: "Cancelado", date: order.canceledAt },
  ].filter((item) => item.date);

  return (
    <section className="admin-card admin-form-card" style={{ maxWidth: 980 }}>
      <div className="admin-page-header">
        <div>
          <h1>Pedido {order.id.slice(0, 8).toUpperCase()}</h1>
          <p className="admin-muted">Estado: {ORDER_STATUS_LABELS[order.status]}</p>
        </div>
        <Link href="/admin/orders" className="admin-inline-link">Volver a pedidos</Link>
      </div>

      <div className="admin-form-grid">
        <section className="admin-fieldset">
          <legend>Cliente</legend>
          <p><strong>{order.customerName}</strong></p>
          <p>{order.customerPhone}</p>
          <p><a className="admin-inline-link" href={buildWhatsAppHref(order.customerPhone)} target="_blank" rel="noreferrer">Abrir chat de WhatsApp</a></p>
          {order.customerEmail ? <p className="admin-muted">{order.customerEmail}</p> : null}
        </section>

        <section className="admin-fieldset">
          <legend>Entrega</legend>
          <p>{deliveryLabel(order.deliveryMethod)}</p>
          {order.shippingGuide ? <p><strong>Guía:</strong> {order.shippingGuide}</p> : null}
          {order.customerAddress ? <p>{order.customerAddress}</p> : null}
          {order.customerCity || order.customerDepartment ? <p className="admin-muted">{[order.customerCity, order.customerDepartment].filter(Boolean).join(", ")}</p> : null}
          {order.observations ? <p className="admin-muted">Observaciones: {order.observations}</p> : null}
        </section>

        <section className="admin-fieldset">
          <legend>Productos</legend>
          <div className="admin-colors-list">
            {order.items.map((item) => (
              <div key={item.id} className="admin-order-item">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={`Foto de ${item.productName}`}
                    width={64}
                    height={64}
                    className="admin-order-thumb"
                  />
                ) : (
                  <div className="admin-order-thumb admin-order-thumb-empty" aria-label="Sin foto">—</div>
                )}
                <div className="admin-order-item-details">
                  <div><strong>{item.productName}</strong> <span className="admin-muted">({item.colorName})</span></div>
                  <div className="admin-muted">Cantidad: {item.quantity}</div>
                  <div>Precio al comprar: {formatCOP(item.unitPrice)}</div>
                  <div>Subtotal: {formatCOP(item.unitPrice * item.quantity)}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-fieldset">
          <legend>Totales</legend>
          <p>Envío: {order.shippingCostConfirmed ? formatCOP(order.shippingCost) : "Por confirmar"}</p>
          <p><strong>Total: {formatCOP(order.totalAmount)}{!order.shippingCostConfirmed ? " + envío por confirmar" : ""}</strong></p>
          {order.status === "PENDING_PAYMENT" ? (
            <p className={expired ? "admin-error" : "admin-muted"}>
              {expired ? "Vencido" : `Vence: ${formatDate(order.paymentExpiresAt)}`}
            </p>
          ) : null}
        </section>

        <section className="admin-fieldset">
          <legend>Historial de estado</legend>
          <div className="admin-colors-list">
            {timeline.map((item) => (
              <p key={item.label}><strong>{item.label}:</strong> {formatDate(item.date)}</p>
            ))}
          </div>
        </section>

        <OrderStatusActions
          key={order.id}
          orderId={order.id}
          status={order.status}
          totalAmount={order.totalAmount}
          shippingCostConfirmed={order.shippingCostConfirmed}
          expired={expired}
          nextStatus={nextStatus}
          deliveryMethod={order.deliveryMethod}
          shippingGuide={order.shippingGuide}
          shippingWhatsappUrl={shippingWhatsappUrl}
        />
      </div>
    </section>
  );
}
