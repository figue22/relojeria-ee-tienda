"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getCartVariants } from "@/app/actions/cart";
import type { CartVariantState } from "@/app/actions/cart";
import { useCart } from "@/components/cart/CartProvider";
import { calculateCartTotal, calculateLineSubtotal, countCartUnits } from "@/lib/cart";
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
  const nextItems: CartStoredItem[] = [];

  for (const item of items) {
    const v = variants[item.colorId];
    if (!v || !v.available || v.stock <= 0) {
      const name = v?.productName ? `"${v.productName}"` : "Un producto";
      notices.push(
        `${name} ya no está disponible y se quitó del carrito.`
      );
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
    nextItems.push({ colorId: item.colorId, quantity });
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
  return { lines, notices, nextItems };
}

export function CartPageContent() {
  const { items, updateQuantity, removeItem, replaceItems } = useCart();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [notices, setNotices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const validatedRef = useRef(false);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    if (validatedRef.current) return;
    validatedRef.current = true;
    const current = itemsRef.current;
    if (current.length === 0) {
      setLines([]);
      setNotices([]);
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const variants = await getCartVariants(current.map((i) => i.colorId));
        const { lines: nextLines, notices: nextNotices, nextItems } = buildDisplay(
          current,
          variants
        );
        const changed =
          nextItems.length !== current.length ||
          nextItems.some((it, idx) => it.colorId !== current[idx]?.colorId || it.quantity !== current[idx]?.quantity);
        if (changed) {
          replaceItems(nextItems);
        }
        setLines(nextLines);
        setNotices(nextNotices);
      } catch {
        setError("No se pudo validar el carrito. Intenta de nuevo.");
      } finally {
        setLoading(false);
      }
    })();
  }, [replaceItems]);

  // sync lines with item quantity/changes after validation (for local updates)
  useEffect(() => {
    if (!validatedRef.current || loading) return;
    setLines((prev) =>
      prev
        .map((line) => {
          const stored = items.find((i) => i.colorId === line.colorId);
          if (!stored) return null;
          return { ...line, quantity: stored.quantity };
        })
        .filter((l): l is CartLine => l !== null)
    );
  }, [items, loading]);

  const itemIdsKey = items.map((i) => i.colorId).join("|");
  useEffect(() => {
    // keep lines in sync when items removed/added post-validation
    if (!validatedRef.current || loading) return;
    setLines((prev) => prev.filter((l) => items.some((i) => i.colorId === l.colorId)));
  }, [itemIdsKey, loading, items]);

  if (loading) {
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
            {notices.map((n, i) => (
              <p key={i} className="cart-notice-warning">
                {n}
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

  const total = calculateCartTotal(lines.map((l) => ({ unitPrice: l.price, quantity: l.quantity })));
  const units = countCartUnits(items);

  return (
    <section className="cart-page">
      <h1 className="cart-title">Carrito</h1>

      {notices.length > 0 ? (
        <div className="cart-notices" aria-live="polite">
          {notices.map((n, i) => (
            <p key={i} className="cart-notice-warning">
              {n}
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
                    −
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
        <button type="button" className="add-to-cart-button cart-continue-btn" disabled>
          Continuar con el pedido
        </button>
      </div>
    </section>
  );
}
