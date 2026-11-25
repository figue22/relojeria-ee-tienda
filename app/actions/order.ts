"use server";

import { headers, cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { validateCheckoutInput } from "@/lib/checkout/validation";
import type { CheckoutFieldErrors, CheckoutInput } from "@/lib/checkout/validation";
import { createOrderFromCart } from "@/lib/orders/create-order";
import type { CartAdjustment } from "@/lib/orders/create-order";
import { getDeliveryLabel, sendAdminOrderBackupEmail } from "@/lib/email/admin-order-backup";
import {
  createOrderConfirmationSession,
  getConfirmationSessionCookieOptions,
  getConfirmationSessionExpiresAt,
} from "@/lib/orders/confirmation-session";
import { consumeOrderRateLimit } from "@/lib/orders/order-rate-limit";
import { getClientIp } from "@/lib/security/rate-limit";

export type SubmitOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; kind: "field_errors"; fieldErrors: CheckoutFieldErrors }
  | {
      ok: false;
      kind: "cart_adjustments";
      adjustedItems: CartAdjustment[];
      message: string;
    }
  | { ok: false; kind: "cart_empty"; message: string }
  | { ok: false; kind: "invalid_delivery"; message: string }
  | { ok: false; kind: "rate_limited"; message: string }
  | { ok: false; kind: "error"; message: string };

function getPaymentTimeoutHours(): number {
  const raw = Number(process.env.PAYMENT_TIMEOUT_HOURS ?? "3");
  if (!Number.isFinite(raw) || raw <= 0) return 3;
  return raw;
}

export async function submitOrder(
  input: CheckoutInput,
  cartItems: Array<{ colorId: string; quantity: number }>
): Promise<SubmitOrderResult> {
  try {
    const rateLimit = await consumeOrderRateLimit(prisma, {
      ip: getClientIp(headers()),
      now: new Date(),
      secret: process.env.RATE_LIMIT_HASH_SECRET ?? process.env.AUTH_SECRET ?? "",
    });
    if (!rateLimit.allowed) {
      return {
        ok: false,
        kind: "rate_limited",
        message: "Has alcanzado el límite de pedidos por hora. Intenta más tarde.",
      };
    }

    const validation = validateCheckoutInput(input);
    if (!validation.ok) {
      return { ok: false, kind: "field_errors", fieldErrors: validation.fieldErrors };
    }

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
      if (result.reason === "invalid_checkout") {
        return {
          ok: false,
          kind: "field_errors",
          fieldErrors: {
            dataConsentAccepted: result.message ?? "Debes aceptar la política de tratamiento de datos.",
          },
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
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
    void sendAdminOrderBackupEmail({
      orderId: result.orderId,
      customerName: validation.value.customerName,
      customerPhone: validation.value.customerPhone,
      deliveryLabel: getDeliveryLabel({
        deliveryMethod: delivery.method,
        localDeliveryCity: delivery.method === "LOCAL_DELIVERY" ? delivery.city : null,
        customerCity: validation.value.customerCity,
        customerDepartment: validation.value.customerDepartment,
      }),
      lines: result.lines,
      total: result.total,
      adminOrderUrl: `${baseUrl}/admin/orders/${result.orderId}`,
    }).catch(() => undefined);

    const sessionExpiresAt = getConfirmationSessionExpiresAt(new Date(), result.paymentExpiresAt);
    const sessionId = await createOrderConfirmationSession(prisma, result.orderId, sessionExpiresAt);
    cookies().set("order_confirmation", sessionId, getConfirmationSessionCookieOptions(sessionExpiresAt));

    return { ok: true, orderId: result.orderId };
  } catch {
    return {
      ok: false,
      kind: "error",
      message: "No se pudo guardar el pedido. Intenta de nuevo.",
    };
  }
}
