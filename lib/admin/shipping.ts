import { DELIVERY_METHODS, type DeliveryMethod } from "../delivery.ts";

export const SHIPPING_GUIDE_MAX_LENGTH = 100;

export type ShippingGuideValidationResult =
  | { ok: true; value: { shippingGuide: string } }
  | { ok: false; reason: "invalid_guide" | "guide_not_allowed"; message: string };

export function normalizeShippingGuideInput(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized || normalized.length > SHIPPING_GUIDE_MAX_LENGTH) return null;
  return normalized;
}

export function validateShippingGuideRegistration(input: {
  deliveryMethod: DeliveryMethod;
  guide?: unknown;
}): ShippingGuideValidationResult {
  if (input.deliveryMethod !== DELIVERY_METHODS.INTERRAPIDISIMO) {
    return {
      ok: false,
      reason: "guide_not_allowed",
      message: "Este pedido no usa guía de transportadora.",
    };
  }

  const guide = normalizeShippingGuideInput(input.guide);
  if (!guide) {
    return {
      ok: false,
      reason: "invalid_guide",
      message: "Ingresa el número de guía de Interrapidísimo.",
    };
  }

  return { ok: true, value: { shippingGuide: guide } };
}

export function getShippingDeliveryLabel(input: {
  deliveryMethod: DeliveryMethod;
  customerCity?: string | null;
  customerDepartment?: string | null;
}): string {
  if (input.deliveryMethod === DELIVERY_METHODS.STORE_PICKUP) return "Recoger en el local";
  if (input.deliveryMethod === DELIVERY_METHODS.LOCAL_DELIVERY) {
    const cities: Record<string, string> = {
      CHINCHINA: "Chinchiná",
      MANIZALES: "Manizales",
      VILLAMARIA: "Villamaría",
    };
    const city = input.customerCity ? cities[input.customerCity] ?? input.customerCity : "";
    return city ? `Domicilio local - ${city}` : "Domicilio local";
  }
  const destination = [input.customerCity, input.customerDepartment].filter(Boolean).join(", ");
  return destination ? `Interrapidísimo - ${destination}` : "Interrapidísimo";
}
