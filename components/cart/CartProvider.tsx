"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { addCartItem, countCartUnits, removeCartItem, updateCartItemQuantity } from "@/lib/cart";
import type { CartStoredItem } from "@/lib/cart";
import { CART_STORAGE_KEY, parseStoredCart, serializeCart } from "@/lib/cart-storage";

type CartContextValue = {
  items: CartStoredItem[];
  count: number;
  hydrated: boolean;
  storageAvailable: boolean;
  addItem: (
    colorId: string,
    quantity: number,
    availableStock: number
  ) => { addedQuantity: number; limited: boolean };
  updateQuantity: (colorId: string, quantity: number, availableStock: number) => void;
  removeItem: (colorId: string) => void;
  replaceItems: (items: CartStoredItem[]) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function itemsEqual(a: CartStoredItem[], b: CartStoredItem[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]?.colorId !== b[i]?.colorId || a[i]?.quantity !== b[i]?.quantity) {
      return false;
    }
  }
  return true;
}

function detectStorageAvailable(): boolean {
  if (typeof window === "undefined") return false;
  const testKey = `${CART_STORAGE_KEY}__probe`;
  try {
    window.localStorage.setItem(testKey, "1");
    const value = window.localStorage.getItem(testKey);
    window.localStorage.removeItem(testKey);
    return value === "1";
  } catch {
    return false;
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartStoredItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const hydratedRef = useRef(false);
  const storageAvailableRef = useRef(false);

  useEffect(() => {
    const available = detectStorageAvailable();
    storageAvailableRef.current = available;
    setStorageAvailable(available);

    let nextItems: CartStoredItem[] = [];
    if (available) {
      try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        const result = parseStoredCart(raw, Date.now());
        if (result.status === "ok") {
          nextItems = result.items;
        } else {
          nextItems = [];
          if (raw != null && raw !== "") {
            window.localStorage.removeItem(CART_STORAGE_KEY);
          }
        }
      } catch {
        nextItems = [];
        storageAvailableRef.current = false;
        setStorageAvailable(false);
      }
    }

    setItems(nextItems);
    hydratedRef.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !storageAvailableRef.current) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(items, Date.now()));
    } catch {
      storageAvailableRef.current = false;
      setStorageAvailable(false);
    }
  }, [items, hydrated]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== CART_STORAGE_KEY) return;
      const result = parseStoredCart(event.newValue, Date.now());
      const nextItems = result.status === "ok" ? result.items : [];
      setItems((prev) => (itemsEqual(prev, nextItems) ? prev : nextItems));
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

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
    setItems((prev) => (itemsEqual(prev, next) ? prev : next));
  }, []);

  const clearCart = useCallback(() => {
    setItems((prev) => (prev.length === 0 ? prev : []));
  }, []);

  const count = useMemo(() => countCartUnits(items), [items]);

  const value = useMemo(
    () => ({
      items,
      count,
      hydrated,
      storageAvailable,
      addItem,
      updateQuantity,
      removeItem,
      replaceItems,
      clearCart,
    }),
    [
      items,
      count,
      hydrated,
      storageAvailable,
      addItem,
      updateQuantity,
      removeItem,
      replaceItems,
      clearCart,
    ]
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
