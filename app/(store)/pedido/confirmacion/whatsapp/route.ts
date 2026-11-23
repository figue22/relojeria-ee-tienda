import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrderIdByConfirmationSession, ORDER_CONFIRMATION_COOKIE } from "@/lib/orders/confirmation-session";
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp/order-message";

function getWhatsAppNumber(): string {
  const value = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (typeof value === "string" && value.trim()) return value.trim();
  return "573014133930";
}

export async function GET(request: Request) {
  const sessionId = cookies().get(ORDER_CONFIRMATION_COOKIE)?.value;
  const orderId = await getOrderIdByConfirmationSession(prisma, sessionId, new Date());
  if (!orderId) {
    return NextResponse.redirect(new URL("/pedido/confirmacion", request.url));
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          color: { select: { name: true } },
          product: { select: { name: true } },
        },
      },
    },
  });
  if (!order) return NextResponse.redirect(new URL("/pedido/confirmacion", request.url));

  const subtotal = order.items.reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0);
  const isLocal = order.deliveryMethod === "LOCAL_DELIVERY";
  const message = buildOrderWhatsAppMessage({
    orderId: order.id,
    lines: order.items.map((item) => ({
      productName: item.product.name,
      colorName: item.color.name,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    })),
    subtotal,
    shippingCost: Number(order.shippingCost),
    shippingCostConfirmed: order.shippingCostConfirmed,
    total: Number(order.totalAmount),
    deliveryMethod: order.deliveryMethod,
    localDeliveryCity: isLocal ? order.customerCity : null,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    customerCity: isLocal ? null : order.customerCity,
    customerDepartment: order.customerDepartment,
    observations: order.observations,
  });

  return NextResponse.redirect(buildWhatsAppUrl(getWhatsAppNumber(), message));
}
