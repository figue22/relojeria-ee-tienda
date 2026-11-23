import { getOrderIdByConfirmationSession } from "./confirmation-session.ts";

type ConfirmationOrder = {
  id: string;
  status: "PENDING_PAYMENT" | "PAID" | "IN_PREPARATION" | "SHIPPED" | "DELIVERED" | "CANCELED";
  totalAmount: unknown;
  shippingCost: unknown;
  shippingCostConfirmed: boolean;
  paymentExpiresAt: Date;
  items: Array<{
    quantity: number;
    unitPrice: unknown;
    color: { name: string };
    product: { name: string };
  }>;
};

export type PublicOrderConfirmation = {
  orderId: string;
  status: ConfirmationOrder["status"];
  canceled: boolean;
  totalAmount: number;
  shippingCost: number;
  shippingCostConfirmed: boolean;
  paymentExpiresAt: Date;
  items: Array<{ productName: string; colorName: string; quantity: number; unitPrice: number }>;
};

export function toPublicOrderConfirmation(order: ConfirmationOrder): PublicOrderConfirmation {
  return {
    orderId: order.id,
    status: order.status,
    canceled: order.status === "CANCELED",
    totalAmount: Number(order.totalAmount),
    shippingCost: Number(order.shippingCost),
    shippingCostConfirmed: order.shippingCostConfirmed,
    paymentExpiresAt: order.paymentExpiresAt,
    items: order.items.map((item) => ({
      productName: item.product.name,
      colorName: item.color.name,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    })),
  };
}

export async function getOrderConfirmationBySession(
  client: object,
  sessionId: string | undefined | null,
  now = new Date()
): Promise<PublicOrderConfirmation | null> {
  const db = client as unknown as {
    orderConfirmationSession: { findUnique: (args: unknown) => Promise<{ orderId: string; expiresAt: Date } | null> };
    order: { findUnique: (args: unknown) => Promise<unknown> };
  };
  const orderId = await getOrderIdByConfirmationSession(db, sessionId, now);
  if (!orderId) return null;
  const order = (await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          color: { select: { name: true } },
          product: { select: { name: true } },
        },
      },
    },
  })) as ConfirmationOrder | null;
  if (!order) return null;
  return toPublicOrderConfirmation(order);
}
