"use server";

import type { DeliveryMethod } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import {
  advanceAdminOrderStatus,
  cancelAdminOrder,
  markOrderAsPaid,
  recordShippingRegistration,
  type AdminOrderActionReason,
} from "@/lib/admin/orders";
import { getShippingDeliveryLabel } from "@/lib/admin/shipping";
import { sendCustomerShippingEmail } from "@/lib/email/customer-shipping-email";

export type OrderActionState = {
  ok: boolean;
  message?: string;
  reason?: AdminOrderActionReason;
};

type ShippingNoticeOrder = {
  id: string;
  customerPhone: string;
  customerEmail: string | null;
  customerCity: string | null;
  customerDepartment: string | null;
  deliveryMethod: DeliveryMethod;
  shippingGuide: string | null;
};

type ShippingNotice = {
  emailMessage: string;
};

function revalidateOrderViews(orderId: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
}

function getEmailNoticeMessage(sent: boolean, reason?: "missing_config" | "missing_recipient" | "send_failed"): string {
  if (sent) return "";
  if (reason === "missing_config") return " No se envió el correo: falta remitente configurado.";
  return " No se pudo enviar el correo al cliente.";
}

async function prepareShippingNotice(
  order: ShippingNoticeOrder,
  options: { sendEmail: boolean },
): Promise<ShippingNotice> {
  const deliveryLabel = getShippingDeliveryLabel({
    deliveryMethod: order.deliveryMethod,
    customerCity: order.customerCity,
    customerDepartment: order.customerDepartment,
  });
  let emailMessage = "";
  if (options.sendEmail && order.customerEmail) {
    const email = await sendCustomerShippingEmail({
      orderId: order.id,
      customerEmail: order.customerEmail,
      deliveryLabel,
      shippingGuide: order.shippingGuide,
    });
    emailMessage = getEmailNoticeMessage(email.sent, email.sent ? undefined : email.reason);
  }
  return { emailMessage };
}

async function getShippedNotice(orderId: string): Promise<ShippingNotice> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      customerPhone: true,
      customerEmail: true,
      customerCity: true,
      customerDepartment: true,
      deliveryMethod: true,
      shippingGuide: true,
    },
  });
  if (!order) return { emailMessage: "" };
  return prepareShippingNotice(order, { sendEmail: true });
}

export async function markPaidAction(
  orderId: string,
  formData: FormData,
): Promise<OrderActionState> {
  const session = await requireAdmin();
  const adminId = String((session?.user as { id?: string } | undefined)?.id ?? "");
  if (!adminId) return { ok: false, message: "Sesión inválida." };

  const shippingCostInput = formData.get("shippingCost");
  const result = await markOrderAsPaid(prisma, {
    orderId,
    adminId,
    shippingCostInput: shippingCostInput ?? undefined,
  });
  if (result.ok) {
    revalidateOrderViews(orderId);
    return { ok: true, message: "Pedido marcado como pagado." };
  }
  return { ok: false, message: result.message, reason: result.reason };
}

export async function advanceStatusAction(
  orderId: string,
  nextStatus: "IN_PREPARATION" | "SHIPPED" | "DELIVERED",
): Promise<OrderActionState> {
  await requireAdmin();
  if (nextStatus === "SHIPPED") {
    const current = await prisma.order.findUnique({
      where: { id: orderId },
      select: { deliveryMethod: true },
    });
    if (!current) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
    if (current.deliveryMethod === "INTERRAPIDISIMO") {
      return {
        ok: false,
        reason: "invalid_guide",
        message: "Este pedido requiere registrar la guía de Interrapidísimo antes de marcarlo como enviado.",
      };
    }
  }

  const result = await advanceAdminOrderStatus(prisma, { orderId, nextStatus });
  if (!result.ok) {
    return { ok: false, message: result.message, reason: result.reason };
  }

  let message = "Estado actualizado.";
  if (nextStatus === "SHIPPED") {
    const notice = await getShippedNotice(orderId);
    message = `Pedido marcado como enviado.${notice.emailMessage}`;
  }

  revalidateOrderViews(orderId);
  return { ok: true, message };
}

export async function cancelOrderAction(orderId: string): Promise<OrderActionState> {
  await requireAdmin();
  const result = await cancelAdminOrder(prisma, { orderId });
  if (result.ok) {
    revalidateOrderViews(orderId);
    revalidatePath("/");
    return { ok: true, message: "Pedido cancelado y stock repuesto." };
  }
  return { ok: false, message: result.message, reason: result.reason };
}

export async function recordShippingAction(
  orderId: string,
  formData: FormData,
): Promise<OrderActionState> {
  await requireAdmin();
  const result = await recordShippingRegistration(prisma, {
    orderId,
    guide: formData.get("shippingGuide") ?? undefined,
  });
  if (!result.ok) {
    return { ok: false, message: result.message, reason: result.reason };
  }

  const notice = await prepareShippingNotice(result.order, { sendEmail: result.transitioned });

  revalidateOrderViews(orderId);
  return {
    ok: true,
    message: result.transitioned
      ? `Pedido marcado como enviado.${notice.emailMessage}`
      : "Guía corregida.",
  };
}
