import Link from "next/link";
import { formatCOP } from "@/lib/format";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_VALUES,
  formatRemainingTime,
  isOrderPaymentExpired,
  listAdminOrders,
} from "@/lib/admin/orders";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-admin";

type SearchParams = {
  q?: string;
  page?: string;
  status?: string;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

function deliveryLabel(method: string) {
  if (method === "STORE_PICKUP") return "Recoger en local";
  if (method === "LOCAL_DELIVERY") return "Domicilio local";
  return "Interrapidísimo";
}

function statusClass(status: string) {
  if (status === "PENDING_PAYMENT") return "admin-status";
  if (status === "CANCELED") return "admin-status admin-status-inactive";
  return "admin-status admin-status-active";
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  await requireAdmin();
  const now = new Date();
  const q = typeof searchParams?.q === "string" ? searchParams.q : "";
  const pageNum = typeof searchParams?.page === "string" ? Number(searchParams.page) : 1;
  const statusParam = typeof searchParams?.status === "string" ? searchParams.status : "";
  const status = ORDER_STATUS_VALUES.includes(statusParam as (typeof ORDER_STATUS_VALUES)[number]) ? statusParam : "";

  const result = await listAdminOrders(prisma, {
    q,
    page: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1,
    status: status || undefined,
  });

  const makeHref = (next: { page?: number; status?: string; q?: string }) => {
    const params = new URLSearchParams();
    const nextQ = next.q ?? q;
    const nextStatus = next.status ?? status;
    const nextPage = next.page ?? 1;
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus) params.set("status", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <section className="admin-card admin-form-card" style={{ maxWidth: 1200 }}>
      <div className="admin-page-header">
        <h1>Pedidos</h1>
      </div>

      <div className="admin-toolbar">
        <form action="/admin/orders" method="get">
          <input type="hidden" name="status" value={status} />
          <label className="admin-field" style={{ flex: 1, margin: 0 }}>
            <span className="sr-only" style={{ position: "absolute", left: -9999 }}>Buscar pedidos</span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Buscar por número, nombre o teléfono"
              className="admin-input admin-search-input"
              aria-label="Buscar por número, nombre o teléfono"
            />
          </label>
          <button type="submit" className="admin-button admin-button-secondary" style={{ width: "auto" }}>Buscar</button>
          {q.trim() ? <Link href={makeHref({ q: "", page: 1 })} className="admin-inline-link">Limpiar</Link> : null}
        </form>
      </div>

      <div className="admin-actions" aria-label="Filtros por estado">
        <Link href={makeHref({ status: "", page: 1 })} className={`admin-button admin-button-secondary admin-link-button${status === "" ? "" : ""}`}>
          Todos ({Object.values(result.counts).reduce((a, b) => a + b, 0)})
        </Link>
        {ORDER_STATUS_VALUES.map((s) => (
          <Link key={s} href={makeHref({ status: s, page: 1 })} className="admin-button admin-button-secondary admin-link-button">
            {ORDER_STATUS_LABELS[s]} ({result.counts[s]})
          </Link>
        ))}
      </div>

      {result.items.length === 0 ? (
        <p className="admin-muted">No hay pedidos para este criterio.</p>
      ) : (
        <>
          <div className="admin-table-wrap admin-table-desktop">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Entrega</th>
                  <th>Total</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((order) => {
                  const expired = order.status === "PENDING_PAYMENT" && isOrderPaymentExpired(order.paymentExpiresAt, now);
                  const remaining = order.status === "PENDING_PAYMENT"
                    ? formatRemainingTime(order.paymentExpiresAt.getTime() - now.getTime())
                    : null;
                  return (
                    <tr key={order.id}>
                      <td><Link href={`/admin/orders/${order.id}`} className="admin-inline-link">{order.id.slice(0, 8).toUpperCase()}</Link></td>
                      <td>{order.customerName}</td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td>{deliveryLabel(order.deliveryMethod)}</td>
                      <td>
                        {formatCOP(order.totalAmount)}
                        {!order.shippingCostConfirmed ? " + envío por confirmar" : ""}
                      </td>
                      <td>
                        <div style={{ display: "grid", gap: 4 }}>
                          <span className={statusClass(order.status)}>{ORDER_STATUS_LABELS[order.status]}</span>
                          {remaining ? <span className={expired ? "admin-error" : "admin-muted"}>{remaining}</span> : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="admin-product-cards">
            {result.items.map((order) => {
              const expired = order.status === "PENDING_PAYMENT" && isOrderPaymentExpired(order.paymentExpiresAt, now);
              const remaining = order.status === "PENDING_PAYMENT"
                ? formatRemainingTime(order.paymentExpiresAt.getTime() - now.getTime())
                : null;
              return (
                <article key={order.id} className="admin-product-card" style={{ gridTemplateColumns: "1fr" }}>
                  <div className="admin-product-card-body">
                    <strong><Link href={`/admin/orders/${order.id}`} className="admin-inline-link">Pedido {order.id.slice(0, 8).toUpperCase()}</Link></strong>
                    <span>{order.customerName}</span>
                    <span className="admin-muted">{formatDate(order.createdAt)}</span>
                    <span>{deliveryLabel(order.deliveryMethod)}</span>
                    <span>{formatCOP(order.totalAmount)}{!order.shippingCostConfirmed ? " + envío por confirmar" : ""}</span>
                    <span className={statusClass(order.status)}>{ORDER_STATUS_LABELS[order.status]}</span>
                    {remaining ? <span className={expired ? "admin-error" : "admin-muted"}>{remaining}</span> : null}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="admin-pagination">
            {result.page > 1 ? <Link href={makeHref({ page: result.page - 1 })} className="admin-button admin-button-secondary admin-link-button">Anterior</Link> : null}
            <span className="admin-muted">Página {result.page} de {result.totalPages} ({result.total} pedidos)</span>
            {result.page < result.totalPages ? <Link href={makeHref({ page: result.page + 1 })} className="admin-button admin-button-secondary admin-link-button">Siguiente</Link> : null}
          </div>
        </>
      )}
    </section>
  );
}
