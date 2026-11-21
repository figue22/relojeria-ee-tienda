export const CART_STORAGE_KEY = "relojeria-ee-cart";
export const CART_STORAGE_VERSION = 1;
export const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000;

import type { CartStoredItem } from "./cart";

type StoredCartPayload = {
  version: number;
  updatedAt: number;
  items: CartStoredItem[];
};

export type ParseStoredCartResult =
  | { status: "ok"; items: CartStoredItem[] }
  | { status: "empty"; reason: "missing" | "expired" | "invalid" | "incompatible" };

function isValidItem(value: unknown): value is CartStoredItem {
  if (!value || typeof value !== "object") return false;
  const item = value as { colorId?: unknown; quantity?: unknown };
  return (
    typeof item.colorId === "string" &&
    item.colorId.length > 0 &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  );
}

export function isCartExpired(updatedAt: number, now: number): boolean {
  return now - updatedAt > CART_TTL_MS;
}

export function serializeCart(items: CartStoredItem[], now: number): string {
  const payload: StoredCartPayload = {
    version: CART_STORAGE_VERSION,
    updatedAt: now,
    items: items
      .filter((item) => typeof item.colorId === "string" && item.colorId.length > 0)
      .map((item) => ({
        colorId: item.colorId,
        quantity: Math.max(1, Math.floor(item.quantity)),
      }))
      .filter((item) => Number.isFinite(item.quantity) && item.quantity > 0),
  };
  return JSON.stringify(payload);
}

export function parseStoredCart(raw: string | null, now: number): ParseStoredCartResult {
  try {
    if (raw == null || raw === "") {
      return { status: "empty", reason: "missing" };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { status: "empty", reason: "invalid" };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { status: "empty", reason: "invalid" };
    }

    const payload = parsed as {
      version?: unknown;
      updatedAt?: unknown;
      items?: unknown;
    };

    const hasVersion = Object.prototype.hasOwnProperty.call(payload, "version");
    if (
      !hasVersion ||
      typeof payload.version !== "number" ||
      !Number.isInteger(payload.version)
    ) {
      return { status: "empty", reason: "invalid" };
    }

    if (payload.version !== CART_STORAGE_VERSION) {
      return { status: "empty", reason: "incompatible" };
    }

    if (typeof payload.updatedAt !== "number" || !Number.isFinite(payload.updatedAt)) {
      return { status: "empty", reason: "invalid" };
    }

    if (!Array.isArray(payload.items)) {
      return { status: "empty", reason: "invalid" };
    }

    if (!payload.items.every(isValidItem)) {
      return { status: "empty", reason: "invalid" };
    }

    if (isCartExpired(payload.updatedAt, now)) {
      return { status: "empty", reason: "expired" };
    }

    return {
      status: "ok",
      items: payload.items.map((item) => ({
        colorId: item.colorId,
        quantity: item.quantity,
      })),
    };
  } catch {
    return { status: "empty", reason: "invalid" };
  }
}
