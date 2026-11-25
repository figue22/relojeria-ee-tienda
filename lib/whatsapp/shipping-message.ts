import type { DeliveryMethod, OrderStatus } from "@prisma/client";
import { getShippingDeliveryLabel } from "../admin/shipping.ts";
import { buildWhatsAppUrl } from "./order-message.ts";

export type ShippingWhatsAppInput = {
  orderId: string;
  deliveryLabel: string;
  shippingGuide: string | null;
};

export function buildShippingWhatsAppMessage(input: ShippingWhatsAppInput): string {
  const shortId = input.orderId.slice(0, 8).toUpperCase();
  const parts = [
    `Hola, tu pedido ${shortId} fue enviado.`,
    `Entrega: ${input.deliveryLabel}.`,
  ];
  if (input.shippingGuide) parts.push(`Número de guía: ${input.shippingGuide}.`);
  parts.push("Gracias por comprar en Relojeria EE.");
  return parts.join("\n");
}

export function buildShippingWhatsAppUrl(
  phone: string,
  input: ShippingWhatsAppInput,
): string | null {
  const digits = String(phone).replace(/\D+/g, "");
  const normalized = digits.startsWith("57") && digits.length === 12
    ? digits
    : digits.length === 10
      ? `57${digits}`
      : null;
  if (!normalized) return null;
  return buildWhatsAppUrl(normalized, buildShippingWhatsAppMessage(input));
}

export function buildShippingWhatsAppUrlForOrder(input: {
  status: OrderStatus;
  orderId: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  customerCity: string | null;
  customerDepartment: string | null;
  shippingGuide: string | null;
}): string | null {
  if (input.status !== "SHIPPED") return null;
  return buildShippingWhatsAppUrl(input.customerPhone, {
    orderId: input.orderId,
    deliveryLabel: getShippingDeliveryLabel({
      deliveryMethod: input.deliveryMethod,
      customerCity: input.customerCity,
      customerDepartment: input.customerDepartment,
    }),
    shippingGuide: input.shippingGuide,
  });
}
