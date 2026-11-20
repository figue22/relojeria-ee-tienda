"use client";

import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import {
  getDefaultSelectedColorId,
  isAllOutOfStock,
  isColorAvailable,
} from "@/lib/product-detail";
import type { ProductDetail } from "@/lib/products";

type Props = {
  product: ProductDetail;
};

type Notice = { type: "success" | "warning"; text: string } | null;

export function ProductPurchaseControls({ product }: Props) {
  const { addItem } = useCart();
  const colors = product.colors;
  const allOut = isAllOutOfStock(colors);

  const [selectedId, setSelectedId] = useState<string | null>(
    getDefaultSelectedColorId(colors)
  );
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState<Notice>(null);

  const selectedColor = useMemo(
    () => colors.find((c) => c.id === selectedId) ?? null,
    [colors, selectedId]
  );

  const selectedAvailable = selectedColor ? isColorAvailable(selectedColor) : false;
  const maxQty = selectedColor ? selectedColor.stock : 0;

  useEffect(() => {
    if (!selectedAvailable) {
      setQuantity(1);
      return;
    }
    setQuantity((q) => Math.min(Math.max(1, q), maxQty));
  }, [selectedId, selectedAvailable, maxQty]);

  function onSelectColor(colorId: string, available: boolean) {
    if (!available) return;
    setSelectedId(colorId);
    setNotice(null);
  }

  function clampQty(value: number) {
    if (!selectedAvailable) return 1;
    return Math.min(Math.max(1, Math.floor(value || 1)), maxQty);
  }

  function onAdd() {
    if (!selectedColor || !selectedAvailable) return;
    const qty = clampQty(quantity);
    const result = addItem(selectedColor.id, qty, selectedColor.stock);
    if (result.addedQuantity > 0 && !result.limited) {
      setNotice({ type: "success", text: "Producto agregado al carrito." });
    } else if (result.addedQuantity > 0 && result.limited) {
      setNotice({
        type: "warning",
        text: `Se agregó hasta el máximo disponible (${selectedColor.stock} unidades).`,
      });
    } else {
      setNotice({
        type: "warning",
        text: "Ya tienes la cantidad máxima disponible en el carrito para este color.",
      });
    }
  }

  const canAdd = selectedAvailable && quantity >= 1 && quantity <= maxQty;

  return (
    <div className="purchase-controls">
      <div className="color-selector">
        <p className="color-selector-label">Color</p>
        <div className="color-options" role="group" aria-label="Colores">
          {colors.map((color) => {
            const available = isColorAvailable(color);
            const selected = selectedId === color.id;
            return (
              <button
                key={color.id}
                type="button"
                className={`color-option${selected ? " selected" : ""}${!available ? " out-of-stock" : ""}`}
                disabled={!available}
                aria-pressed={selected}
                onClick={() => onSelectColor(color.id, available)}
              >
                <span className="color-option-name">{color.name}</span>
                <span className="color-option-status">
                  {available ? "Disponible" : "Agotado"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedAvailable ? (
        <div className="quantity-selector">
          <label className="quantity-label" htmlFor="quantity">
            Cantidad
          </label>
          <div className="quantity-controls">
            <button
              type="button"
              className="quantity-btn"
              aria-label="Disminuir cantidad"
              onClick={() => setQuantity((q) => clampQty(q - 1))}
              disabled={quantity <= 1}
            >
              −
            </button>
            <input
              id="quantity"
              className="quantity-input"
              type="number"
              min={1}
              max={maxQty}
              value={quantity}
              onChange={(e) => setQuantity(clampQty(Number(e.target.value)))}
            />
            <button
              type="button"
              className="quantity-btn"
              aria-label="Aumentar cantidad"
              onClick={() => setQuantity((q) => clampQty(q + 1))}
              disabled={quantity >= maxQty}
            >
              +
            </button>
          </div>
        </div>
      ) : null}

      {notice ? (
        <p className={notice.type === "success" ? "cart-notice-success" : "cart-notice-warning"}>
          {notice.text}
        </p>
      ) : null}

      <button
        type="button"
        className="add-to-cart-button"
        disabled={!canAdd || allOut}
        onClick={onAdd}
      >
        Agregar al carrito
      </button>
    </div>
  );
}
