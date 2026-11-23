import { prisma } from "@/lib/db";
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from "@/lib/whatsapp/order-message.ts";

function getWhatsAppNumber(): string {
  const value = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  if (typeof value === "string" && value.trim()) return value.trim();
  return "573014133930";
}

export async function getOrderWhatsAppUrl(orderId: string): Promise<string | null> {
  if (!orderId || typeof orderId !== "string") return null;
  try {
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
    if (!order) return null;

    const subtotal = order.items.reduce(
      (sum, item) => sum + Number(item.unitPrice) * item.quantity,
      0
    );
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
    return buildWhatsAppUrl(getWhatsAppNumber(), message);
  } catch {
    return null;
  }
}
