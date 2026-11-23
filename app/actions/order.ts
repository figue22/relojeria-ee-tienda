"use server";

import { prisma } from "@/lib/db";
import { validateCheckoutInput } from "@/lib/checkout/validation";
import type { CheckoutFieldErrors, CheckoutInput } from "@/lib/checkout/validation";
import { createOrderFromCart } from "@/lib/orders/create-order";
import type { CartAdjustment } from "@/lib/orders/create-order";
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp/order-message";

export type SubmitOrderResult =
  | { ok: true; orderId: string; whatsappUrl: string }
  | { ok: false; kind: "field_errors"; fieldErrors: CheckoutFieldErrors }
  | {
      ok: false;
      kind: "cart_adjustments";
      adjustedItems: CartAdjustment[];
      message: string;
    }
  | { ok: false; kind: "cart_empty"; message: string }
  | { ok: false; kind: "invalid_delivery"; message: string }
  | { ok: false; kind: "error"; message: string };

function getPaymentTimeoutHours(): number {
  const raw = Number(process.env.PAYMENT_TIMEOUT_HOURS ?? "3");
  if (!Number.isFinite(raw) || raw <= 0) return 3;
  return raw;
}

function getWhatsAppNumber(): string {
  const value = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (typeof value === "string" && value.trim()) return value.trim();
  return "573014133930";
}

export async function submitOrder(
  input: CheckoutInput,
  cartItems: Array<{ colorId: string; quantity: number }>
): Promise<SubmitOrderResult> {
  const validation = validateCheckoutInput(input);
  if (!validation.ok) {
    return { ok: false, kind: "field_errors", fieldErrors: validation.fieldErrors };
  }

  try {
    const result = await createOrderFromCart(prisma, {
      cartItems,
      checkout: validation.value,
      now: new Date(),
      paymentTimeoutHours: getPaymentTimeoutHours(),
    });

    if (!result.ok) {
      if (result.reason === "cart_empty") {
        return {
          ok: false,
          kind: "cart_empty",
          message: result.message ?? "Tu carrito está vacío.",
        };
      }
      if (result.reason === "invalid_delivery") {
        return {
          ok: false,
          kind: "invalid_delivery",
          message: result.message ?? "La forma de entrega no es válida.",
        };
      }
      return {
        ok: false,
        kind: "cart_adjustments",
        adjustedItems: result.adjustedItems ?? [],
        message:
          result.message ??
          "Algunos productos cambiaron. Revisa tu carrito e intenta de nuevo.",
      };
    }

    const delivery = validation.value.delivery;
    const message = buildOrderWhatsAppMessage({
      orderId: result.orderId,
      lines: result.lines,
      subtotal: result.subtotal,
      shippingCost: result.shippingCost,
      shippingCostConfirmed: result.shippingCostConfirmed,
      total: result.total,
      deliveryMethod: delivery.method,
      localDeliveryCity: delivery.method === "LOCAL_DELIVERY" ? delivery.city : null,
      customerName: validation.value.customerName,
      customerPhone: validation.value.customerPhone,
      customerAddress: validation.value.customerAddress,
      customerCity: validation.value.customerCity,
      customerDepartment: validation.value.customerDepartment,
      observations: validation.value.observations,
    });

    const whatsappUrl = buildWhatsAppUrl(getWhatsAppNumber(), message);
    return { ok: true, orderId: result.orderId, whatsappUrl };
  } catch {
    return {
      ok: false,
      kind: "error",
      message: "No se pudo guardar el pedido. Intenta de nuevo.",
    };
  }
}

