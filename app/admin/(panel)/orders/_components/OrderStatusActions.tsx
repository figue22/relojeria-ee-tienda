"use client";

import { useRef, useState, useTransition } from "react";
import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { formatCOP } from "@/lib/format";
import type { OrderStatus } from "@prisma/client";
import {
  advanceStatusAction,
  cancelOrderAction,
  markPaidAction,
  type OrderActionState,
} from "../actions";

const initialState: OrderActionState = { ok: false };

function nextLabel(status: OrderStatus | null) {
  if (status === "IN_PREPARATION") return "Marcar en preparación";
  if (status === "SHIPPED") return "Marcar enviado";
  if (status === "DELIVERED") return "Marcar entregado";
  return null;
}

export function OrderStatusActions({
  orderId,
  status,
  totalAmount,
  shippingCostConfirmed,
  expired,
  nextStatus,
}: {
  orderId: string;
  status: OrderStatus;
  totalAmount: number;
  shippingCostConfirmed: boolean;
  expired: boolean;
  nextStatus: OrderStatus | null;
}) {
  const router = useRouter();
  const markPaidDialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelDialogRef = useRef<HTMLDialogElement | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [markPaidState, markPaidFormAction] = useFormState(
    markPaidAction.bind(null, orderId),
    initialState,
  );

  const canModify = status !== "CANCELED" && status !== "DELIVERED";
  const nextActionLabel = nextLabel(nextStatus);

  async function onAdvance() {
    if (!nextStatus || (nextStatus !== "IN_PREPARATION" && nextStatus !== "SHIPPED" && nextStatus !== "DELIVERED")) return;
    setMessage(null);
    startTransition(async () => {
      const result = await advanceStatusAction(orderId, nextStatus);
      setMessage(result.message ?? (result.ok ? "Estado actualizado." : "No se pudo actualizar."));
      router.refresh();
    });
  }

  async function onCancel() {
    setMessage(null);
    startTransition(async () => {
      const result = await cancelOrderAction(orderId);
      cancelDialogRef.current?.close();
      setMessage(result.message ?? (result.ok ? "Pedido cancelado." : "No se pudo cancelar."));
      router.refresh();
    });
  }

  return (
    <section className="admin-fieldset">
      <legend>Acciones</legend>
      {message ? <p className={message.includes("No se pudo") || message.includes("cambió") || message.includes("no se puede") ? "admin-error" : "admin-success"} role="status">{message}</p> : null}
      {markPaidState.message ? <p className={markPaidState.ok ? "admin-success" : "admin-error"} role="status">{markPaidState.message}</p> : null}

      <div className="admin-actions">
        {status === "PENDING_PAYMENT" ? (
          <button type="button" className="admin-button" style={{ width: "auto" }} onClick={() => markPaidDialogRef.current?.showModal()}>
            Marcar como pagado
          </button>
        ) : null}

        {nextActionLabel && status !== "PENDING_PAYMENT" ? (
          <button type="button" className="admin-button admin-button-secondary" style={{ width: "auto" }} disabled={isPending} onClick={onAdvance}>
            {nextActionLabel}
          </button>
        ) : null}

        {status === "PENDING_PAYMENT" ? (
          <button type="button" className="admin-button admin-button-danger" style={{ width: "auto" }} disabled={isPending} onClick={() => cancelDialogRef.current?.showModal()}>
            Cancelar pedido
          </button>
        ) : null}

        {!canModify ? <p className="admin-muted">Este pedido no se puede modificar.</p> : null}
      </div>

      <dialog ref={markPaidDialogRef} className="admin-dialog" aria-labelledby={`mark-paid-title-${orderId}`}>
        <div className="admin-dialog-content">
          <h2 id={`mark-paid-title-${orderId}`} className="admin-dialog-title">Confirmar pago</h2>
          <p className="admin-muted">¿Confirmas que recibiste el pago de {formatCOP(totalAmount)} del pedido #{orderId.slice(0, 8).toUpperCase()}?</p>
          {expired ? <p className="admin-error">El plazo de pago venció. Solo marca como pagado si confirmaste el pago.</p> : null}
          <form action={async (fd) => { await markPaidFormAction(fd); markPaidDialogRef.current?.close(); router.refresh(); }} className="admin-form" style={{ gap: 12 }}>
            {!shippingCostConfirmed ? (
              <label className="admin-field">
                <span>Costo de envío (COP)</span>
                <input name="shippingCost" type="number" min="0" step="1" inputMode="numeric" required className="admin-input" />
                <span className="admin-help">El envío está por confirmar. Ingresa el costo antes de marcar como pagado.</span>
              </label>
            ) : null}
            <div className="admin-dialog-actions">
              <button type="button" className="admin-button admin-button-secondary" onClick={() => markPaidDialogRef.current?.close()}>Volver</button>
              <button type="submit" className="admin-button">Confirmar pago</button>
            </div>
          </form>
        </div>
      </dialog>

      <dialog ref={cancelDialogRef} className="admin-dialog" aria-labelledby={`cancel-title-${orderId}`}>
        <div className="admin-dialog-content">
          <h2 id={`cancel-title-${orderId}`} className="admin-dialog-title">Cancelar pedido</h2>
          <p className="admin-muted">Se repondrá el stock del pedido.</p>
          <div className="admin-dialog-actions">
            <button type="button" className="admin-button admin-button-secondary" onClick={() => cancelDialogRef.current?.close()}>Volver</button>
            <button type="button" className="admin-button admin-button-danger" disabled={isPending} onClick={onCancel}>Cancelar pedido</button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
