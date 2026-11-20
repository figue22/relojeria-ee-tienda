"use client";

import { useState } from "react";
import {
  getDefaultSelectedColorId,
  isColorAvailable,
} from "@/lib/product-detail";
import type { ProductDetailColor } from "@/lib/products";

type Props = {
  colors: ProductDetailColor[];
};

export function ColorSelector({ colors }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(
    getDefaultSelectedColorId(colors)
  );

  return (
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
              onClick={() => {
                if (available) setSelectedId(color.id);
              }}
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
  );
}
