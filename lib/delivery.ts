export const DELIVERY_METHODS = {
  STORE_PICKUP: "STORE_PICKUP",
  LOCAL_DELIVERY: "LOCAL_DELIVERY",
  INTERRAPIDISIMO: "INTERRAPIDISIMO",
} as const;

export const LOCAL_DELIVERY_CITIES = {
  CHINCHINA: "CHINCHINA",
  MANIZALES: "MANIZALES",
  VILLAMARIA: "VILLAMARIA",
} as const;

export const LOCAL_DELIVERY_COSTS: Record<LocalDeliveryCity, number> = {
  CHINCHINA: 0,
  MANIZALES: 6000,
  VILLAMARIA: 5000,
};

export type DeliveryMethod = (typeof DELIVERY_METHODS)[keyof typeof DELIVERY_METHODS];
export type LocalDeliveryCity =
  (typeof LOCAL_DELIVERY_CITIES)[keyof typeof LOCAL_DELIVERY_CITIES];

export type DeliverySelection =
  | { method: typeof DELIVERY_METHODS.STORE_PICKUP }
  | { method: typeof DELIVERY_METHODS.LOCAL_DELIVERY; city: LocalDeliveryCity }
  | { method: typeof DELIVERY_METHODS.INTERRAPIDISIMO };

export type DeliveryQuote = {
  shippingCost: number;
  shippingCostConfirmed: boolean;
  total: number;
};

export type DeliveryValidationResult =
  | { ok: true; value: DeliverySelection }
  | { ok: false; error: string };

export type DeliveryQuoteResult =
  | { ok: true; quote: DeliveryQuote }
  | { ok: false; error: string };

const methodValues = new Set<string>(Object.values(DELIVERY_METHODS));
const localCityValues = new Set<string>(Object.values(LOCAL_DELIVERY_CITIES));

export function validateDeliverySelection(input: unknown): DeliveryValidationResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "INVALID_DELIVERY_SELECTION" };
  }

  const candidate = input as { method?: unknown; city?: unknown };
  if (typeof candidate.method !== "string" || !methodValues.has(candidate.method)) {
    return { ok: false, error: "INVALID_DELIVERY_METHOD" };
  }

  if (candidate.method === DELIVERY_METHODS.STORE_PICKUP) {
    return { ok: true, value: { method: DELIVERY_METHODS.STORE_PICKUP } };
  }

  if (candidate.method === DELIVERY_METHODS.INTERRAPIDISIMO) {
    return { ok: true, value: { method: DELIVERY_METHODS.INTERRAPIDISIMO } };
  }

  if (
    typeof candidate.city !== "string" ||
    !localCityValues.has(candidate.city)
  ) {
    return { ok: false, error: "INVALID_LOCAL_DELIVERY_CITY" };
  }

  return {
    ok: true,
    value: {
      method: DELIVERY_METHODS.LOCAL_DELIVERY,
      city: candidate.city as LocalDeliveryCity,
    },
  };
}

export function getDeliveryQuote(
  subtotal: number,
  selection: unknown
): DeliveryQuoteResult {
  if (!Number.isFinite(subtotal) || subtotal < 0 || !Number.isInteger(subtotal)) {
    return { ok: false, error: "INVALID_SUBTOTAL" };
  }

  const validation = validateDeliverySelection(selection);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const value = validation.value;

  if (value.method === DELIVERY_METHODS.STORE_PICKUP) {
    return {
      ok: true,
      quote: { shippingCost: 0, shippingCostConfirmed: true, total: subtotal },
    };
  }

  if (value.method === DELIVERY_METHODS.INTERRAPIDISIMO) {
    return {
      ok: true,
      quote: { shippingCost: 0, shippingCostConfirmed: false, total: subtotal },
    };
  }

  const shippingCost = LOCAL_DELIVERY_COSTS[value.city];
  return {
    ok: true,
    quote: {
      shippingCost,
      shippingCostConfirmed: true,
      total: subtotal + shippingCost,
    },
  };
}
