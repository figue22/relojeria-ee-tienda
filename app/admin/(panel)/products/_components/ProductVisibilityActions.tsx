"use client";

import { useRef } from "react";
import {
  activateProductAction,
  deactivateProductAction,
} from "../actions";

export function ProductVisibilityActions({
  productId,
  productName,
  active,
}: {
  productId: string;
  productName: string;
  active: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const activateAction = activateProductAction.bind(null, productId);
  const deactivateAction = deactivateProductAction.bind(null, productId);

  if (!active) {
    return (
      <form action={activateAction}>
        <button type="submit" className="admin-button admin-button-secondary">
          Activar
        </button>
      </form>
    );
  }

  return (
    <>
      <button
        type="button"
        className="admin-button admin-button-danger"
        onClick={() => dialogRef.current?.showModal()}
      >
        Quitar de la tienda
      </button>
      <dialog
        ref={dialogRef}
        className="admin-dialog"
        aria-labelledby={`deactivate-title-${productId}`}
      >
        <div className="admin-dialog-content">
          <h2 id={`deactivate-title-${productId}`} className="admin-dialog-title">
            ¿Quitar {productName} de la tienda?
          </h2>
          <p className="admin-muted">
            Dejará de verse en el catálogo. Los pedidos anteriores no cambian.
            Puedes volver a activarlo cuando quieras.
          </p>
          <div className="admin-dialog-actions">
            <button
              type="button"
              className="admin-button admin-button-secondary"
              autoFocus
              onClick={() => dialogRef.current?.close()}
            >
              Cancelar
            </button>
            <form action={deactivateAction}>
              <button type="submit" className="admin-button admin-button-danger">
                Quitar de la tienda
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
