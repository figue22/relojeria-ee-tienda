"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatCOP } from "@/lib/format";
import type { DeliveryMethod, OrderStatus } from "@prisma/client";
import {
  advanceStatusAction,
  cancelOrderAction,
  markPaidAction,
  recordShippingAction,
  type OrderActionState,
} from "../actions";

type Feedback = {
  ok: boolean;
  message: string;
};

type AdvanceStatus = Parameters<typeof advanceStatusAction>[1];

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
  deliveryMethod,
  shippingGuide,
  shippingWhatsappUrl,
}: {
  orderId: string;
  status: OrderStatus;
  totalAmount: number;
  shippingCostConfirmed: boolean;
  expired: boolean;
  nextStatus: OrderStatus | null;
  deliveryMethod: DeliveryMethod;
  shippingGuide: string | null;
  shippingWhatsappUrl: string | null;
}) {
  const router = useRouter();
  const markPaidDialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelDialogRef = useRef<HTMLDialogElement | null>(null);
  const shippingDialogRef = useRef<HTMLDialogElement | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isPending, startTransition] = useTransition();

  const canModify = status !== "CANCELED" && status !== "DELIVERED";
  const isInterrapidisimo = deliveryMethod === "INTERRAPIDISIMO";
  const canRecordShipping = isInterrapidisimo && (status === "IN_PREPARATION" || status === "SHIPPED");
  const advanceLabel = nextStatus === "SHIPPED" && isInterrapidisimo ? null : nextLabel(nextStatus);

  useEffect(() => {
    setFeedback(null);
  }, [orderId]);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  function applyResult(result: OrderActionState, fallback: string) {
    setFeedback({
      ok: result.ok,
      message: result.message ?? fallback,
    });
  }

  async function onAdvance() {
    if (!nextStatus || isPending) return;
    if (nextStatus === "SHIPPED" && isInterrapidisimo) return;
    if (nextStatus !== "IN_PREPARATION" && nextStatus !== "SHIPPED" && nextStatus !== "DELIVERED") return;
    const targetStatus: AdvanceStatus = nextStatus;
    startTransition(async () => {
      const result = await advanceStatusAction(orderId, targetStatus);
      applyResult(result, result.ok ? "Estado actualizado." : "No se pudo actualizar.");
      router.refresh();
    });
  }

  async function onCancel() {
    if (isPending) return;
    startTransition(async () => {
      const result = await cancelOrderAction(orderId);
      cancelDialogRef.current?.close();
      applyResult(result, result.ok ? "Pedido cancelado." : "No se pudo cancelar.");
      router.refresh();
    });
  }

  return (
    <section className="admin-fieldset">
      <legend>Acciones</legend>
      {feedback ? (
        <div className={feedback.ok ? "admin-success" : "admin-error"} role="status">
          <p>{feedback.message}</p>
        </div>
      ) : null}

      {status === "SHIPPED" && shippingWhatsappUrl ? (
        <div className="admin-shipping-notice">
          <a className="admin-inline-link" href={shippingWhatsappUrl} target="_blank" rel="noreferrer">
            Abrir WhatsApp para avisar al cliente
          </a>
          <p className="admin-help">El enlace permanecerá disponible mientras el pedido esté enviado.</p>
        </div>
      ) : null}

      <div className="admin-actions">
        {status === "PENDING_PAYMENT" ? (
          <button type="button" className="admin-button" style={{ width: "auto" }} onClick={() => markPaidDialogRef.current?.showModal()}>
            Marcar como pagado
          </button>
        ) : null}

        {advanceLabel && status !== "PENDING_PAYMENT" ? (
          <button type="button" className="admin-button admin-button-secondary" style={{ width: "auto" }} disabled={isPending} onClick={onAdvance}>
            {advanceLabel}
          </button>
        ) : null}

        {canRecordShipping ? (
          <button
            type="button"
            className="admin-button admin-button-secondary"
            style={{ width: "auto" }}
            disabled={isPending}
            onClick={() => shippingDialogRef.current?.showModal()}
          >
            {status === "IN_PREPARATION" ? "Marcar enviado" : "Corregir guía"}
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
          <form
            action={async (fd) => {
              startTransition(async () => {
                const result = await markPaidAction(orderId, fd);
                markPaidDialogRef.current?.close();
                applyResult(result, result.ok ? "Pedido marcado como pagado." : "No se pudo marcar como pagado.");
                router.refresh();
              });
            }}
            className="admin-form"
            style={{ gap: 12 }}
          >
            {!shippingCostConfirmed ? (
              <label className="admin-field">
                <span>Costo de envío (COP)</span>
                <input name="shippingCost" type="number" min="0" step="1" inputMode="numeric" required className="admin-input" />
                <span className="admin-help">El envío está por confirmar. Ingresa el costo antes de marcar como pagado.</span>
              </label>
            ) : null}
            <div className="admin-dialog-actions">
              <button type="button" className="admin-button admin-button-secondary" onClick={() => markPaidDialogRef.current?.close()}>Volver</button>
              <button type="submit" className="admin-button" disabled={isPending}>Confirmar pago</button>
            </div>
          </form>
        </div>
      </dialog>

      {canRecordShipping ? (
        <dialog ref={shippingDialogRef} className="admin-dialog" aria-labelledby={`shipping-title-${orderId}`}>
          <div className="admin-dialog-content">
            <h2 id={`shipping-title-${orderId}`} className="admin-dialog-title">
              {status === "IN_PREPARATION" ? "Registrar guía" : "Corregir guía"}
            </h2>
            <p className="admin-muted">La entrega elegida por el cliente es Interrapidísimo. Ingresa el número de guía.</p>
            <form
              action={async (fd) => {
                startTransition(async () => {
                  const result = await recordShippingAction(orderId, fd);
                  shippingDialogRef.current?.close();
                  applyResult(result, result.ok ? "Guía guardada." : "No se pudo guardar la guía.");
                  router.refresh();
                });
              }}
              className="admin-form"
              style={{ gap: 12 }}
            >
              <label className="admin-field">
                <span>Número de guía</span>
                <input
                  name="shippingGuide"
                  className="admin-input"
                  maxLength={100}
                  defaultValue={shippingGuide ?? ""}
                  required
                />
              </label>
              <p className="admin-help">El enlace de WhatsApp se prepara después de guardar; debes enviarlo desde WhatsApp.</p>
              <div className="admin-dialog-actions">
                <button type="button" className="admin-button admin-button-secondary" onClick={() => shippingDialogRef.current?.close()}>Cerrar</button>
                <button type="submit" className="admin-button" disabled={isPending}>Guardar guía</button>
              </div>
            </form>
          </div>
        </dialog>
      ) : null}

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
