"use client";

import { useCart } from "@/components/cart/CartProvider";

export function CartPersistenceNotice() {
  const { hydrated, storageAvailable } = useCart();

  if (!hydrated || storageAvailable) {
    return null;
  }

  return (
    <p className="cart-persistence-notice" role="status" aria-live="polite">
      Tu carrito se guarda en memoria y se perderá al cerrar la página.
    </p>
  );
}
