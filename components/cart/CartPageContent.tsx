"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getCartVariants } from "@/app/actions/cart";
import type { CartVariantState } from "@/app/actions/cart";
import { useCart } from "@/components/cart/CartProvider";
import { calculateCartTotal, calculateLineSubtotal, countCartUnits, reconcileCartItems } from "@/lib/cart";
import type { CartStoredItem } from "@/lib/cart";
import { formatCOP } from "@/lib/format";

type CartLine = {
  colorId: string;
  quantity: number;
  stock: number;
  productName: string;
  brandName: string;
  colorName: string;
  imageUrl: string;
  price: number;
};

function buildDisplay(
  items: CartStoredItem[],
  variants: Record<string, CartVariantState>
): { lines: CartLine[]; notices: string[]; nextItems: CartStoredItem[] } {
  const notices: string[] = [];
  const lines: CartLine[] = [];
  const stockByColorId: Record<string, number> = {};

  for (const [colorId, variant] of Object.entries(variants)) {
    stockByColorId[colorId] = variant.available ? variant.stock : 0;
  }

  for (const item of items) {
    const v = variants[item.colorId];
    if (!v || !v.available || v.stock <= 0) {
      const name = v?.productName ? `"${v.productName}"` : "Un producto";
      notices.push(`${name} ya no está disponible y se quitó del carrito.`);
      continue;
    }
    const productName = v.productName ?? "Producto";
    const brandName = v.brandName ?? "";
    const colorName = v.colorName ?? "";
    const imageUrl = v.imageUrl ?? "";
    const price = v.price ?? 0;

    let quantity = item.quantity;
    if (quantity > v.stock) {
      quantity = v.stock;
      notices.push(
        `La cantidad de ${productName} (${colorName}) se ajustó a ${v.stock} por disponibilidad.`
      );
    }
    if (quantity < 1) {
      notices.push(`${productName} (${colorName}) ya no está disponible y se quitó del carrito.`);
      continue;
    }
    lines.push({
      colorId: item.colorId,
      quantity,
      stock: v.stock,
      productName,
      brandName,
      colorName,
      imageUrl,
      price,
    });
  }
  return { lines, notices, nextItems: reconcileCartItems(items, stockByColorId) };
}

function toItemsKey(items: CartStoredItem[]): string {
  return items.map((item) => `${item.colorId}:${item.quantity}`).join("|");
}

export function CartPageContent() {
  const { items, hydrated, updateQuantity, removeItem, replaceItems } = useCart();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [notices, setNotices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const adjustmentRef = useRef<{ key: string; notices: string[] } | null>(null);

  const itemsKey = useMemo(() => toItemsKey(items), [items]);

  useEffect(() => {
    if (!hydrated) {
      setLoading(true);
      return;
    }

    let cancelled = false;

    async function validateCart() {
      setLoading(true);
      setError(null);

      if (items.length === 0) {
        const adjustment = adjustmentRef.current;
        if (adjustment && adjustment.key === itemsKey) {
          setNotices(adjustment.notices);
        } else {
          adjustmentRef.current = null;
          setNotices([]);
        }
        setLines([]);
        setLoading(false);
        return;
      }

      try {
        const variants = await getCartVariants(items.map((item) => item.colorId));
        if (cancelled) return;

        const { lines: nextLines, notices: nextNotices, nextItems } = buildDisplay(items, variants);
        const changed =
          nextItems.length !== items.length ||
          nextItems.some(
            (item, index) =>
              item.colorId !== items[index]?.colorId || item.quantity !== items[index]?.quantity
          );
        const nextItemsKey = toItemsKey(nextItems);

        if (changed) {
          adjustmentRef.current = { key: nextItemsKey, notices: nextNotices };
          replaceItems(nextItems);
          setNotices(nextNotices);
        } else if (adjustmentRef.current?.key === itemsKey) {
          setNotices(adjustmentRef.current.notices);
        } else {
          adjustmentRef.current = null;
          setNotices([]);
        }

        setLines(nextLines);
      } catch {
        if (!cancelled) {
          setError("No se pudo validar el carrito. Intenta de nuevo.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void validateCart();

    return () => {
      cancelled = true;
    };
  }, [hydrated, items, itemsKey, replaceItems]);

  if (!hydrated || loading) {
    return (
      <section className="cart-page">
        <h1 className="cart-title">Carrito</h1>
        <p className="admin-muted">Cargando carrito...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="cart-page">
        <h1 className="cart-title">Carrito</h1>
        <p className="catalog-error">{error}</p>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="cart-page">
        <h1 className="cart-title">Carrito</h1>
        {notices.length > 0 ? (
          <div className="cart-notices" aria-live="polite">
            {notices.map((notice, index) => (
              <p key={`${notice}-${index}`} className="cart-notice-warning">
                {notice}
              </p>
            ))}
          </div>
        ) : null}
        <div className="cart-empty">
          <p>Tu carrito está vacío.</p>
          <Link href="/" className="load-more-button cart-empty-link">
            Ver catálogo
          </Link>
        </div>
      </section>
    );
  }

  const total = calculateCartTotal(lines.map((line) => ({ unitPrice: line.price, quantity: line.quantity })));
  const units = countCartUnits(items);

  return (
    <section className="cart-page">
      <h1 className="cart-title">Carrito</h1>

      {notices.length > 0 ? (
        <div className="cart-notices" aria-live="polite">
          {notices.map((notice, index) => (
            <p key={`${notice}-${index}`} className="cart-notice-warning">
              {notice}
            </p>
          ))}
        </div>
      ) : null}

      <div className="cart-lines">
        {lines.map((line) => (
          <article key={line.colorId} className="cart-line">
            <div className="cart-line-image-wrap">
              {line.imageUrl ? (
                <Image
                  src={line.imageUrl}
                  alt={line.productName}
                  width={120}
                  height={120}
                  className="cart-line-image"
                />
              ) : null}
            </div>
            <div className="cart-line-body">
              <p className="product-brand">{line.brandName}</p>
              <h2 className="cart-line-name">{line.productName}</h2>
              <p className="cart-line-color">Color: {line.colorName}</p>
              <p className="cart-line-price">Precio: {formatCOP(line.price)}</p>
              <div className="cart-line-controls">
                <div className="quantity-controls">
                  <button
                    type="button"
                    className="quantity-btn"
                    aria-label="Disminuir cantidad"
                    onClick={() => updateQuantity(line.colorId, line.quantity - 1, line.stock)}
                    disabled={line.quantity <= 1}
                  >
                    -
                  </button>
                  <span className="quantity-display" aria-label="Cantidad">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    className="quantity-btn"
                    aria-label="Aumentar cantidad"
                    onClick={() => updateQuantity(line.colorId, line.quantity + 1, line.stock)}
                    disabled={line.quantity >= line.stock}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="cart-remove-btn"
                  onClick={() => removeItem(line.colorId)}
                >
                  Quitar
                </button>
              </div>
              <p className="cart-line-subtotal">
                Subtotal: {formatCOP(calculateLineSubtotal(line.price, line.quantity))}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div className="cart-summary">
        <p className="cart-summary-row">
          <span>Subtotal</span>
          <span>{formatCOP(total)}</span>
        </p>
        <p className="cart-summary-row cart-summary-total">
          <span>Total (sin envío)</span>
          <span>{formatCOP(total)}</span>
        </p>
        <p className="admin-muted">Unidades: {units}</p>
        <Link href="/checkout" className="add-to-cart-button cart-continue-btn cart-empty-link">
          Continuar con el pedido
        </Link>
      </div>
    </section>
  );
}

