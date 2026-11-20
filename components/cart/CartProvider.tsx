"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { addCartItem, countCartUnits, removeCartItem, updateCartItemQuantity } from "@/lib/cart";
import type { CartStoredItem } from "@/lib/cart";

type CartContextValue = {
  items: CartStoredItem[];
  count: number;
  addItem: (
    colorId: string,
    quantity: number,
    availableStock: number
  ) => { addedQuantity: number; limited: boolean };
  updateQuantity: (colorId: string, quantity: number, availableStock: number) => void;
  removeItem: (colorId: string) => void;
  replaceItems: (items: CartStoredItem[]) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartStoredItem[]>([]);

  const addItem = useCallback(
    (colorId: string, quantity: number, availableStock: number) => {
      let outcome = { addedQuantity: 0, limited: false };
      setItems((prev) => {
        const result = addCartItem(prev, { colorId, quantity, availableStock });
        outcome = { addedQuantity: result.addedQuantity, limited: result.limited };
        return result.items;
      });
      return outcome;
    },
    []
  );

  const updateQuantity = useCallback(
    (colorId: string, quantity: number, availableStock: number) => {
      setItems((prev) => updateCartItemQuantity(prev, colorId, quantity, availableStock));
    },
    []
  );

  const removeItem = useCallback((colorId: string) => {
    setItems((prev) => removeCartItem(prev, colorId));
  }, []);

  const replaceItems = useCallback((next: CartStoredItem[]) => {
    setItems(next);
  }, []);

  const count = useMemo(() => countCartUnits(items), [items]);

  const value = useMemo(
    () => ({ items, count, addItem, updateQuantity, removeItem, replaceItems }),
    [items, count, addItem, updateQuantity, removeItem, replaceItems]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
