"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";
import {
  advanceAdminOrderStatus,
  cancelAdminOrder,
  markOrderAsPaid,
  type AdminOrderActionResult,
} from "@/lib/admin/orders";

export type OrderActionState = {
  ok: boolean;
  message?: string;
  reason?: AdminOrderActionResult extends infer R ? R extends { reason: infer K } ? K : never : never;
};

function revalidateOrderViews(orderId: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
}

export async function markPaidAction(
  orderId: string,
  _prev: OrderActionState,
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
  const result = await advanceAdminOrderStatus(prisma, { orderId, nextStatus });
  if (result.ok) {
    revalidateOrderViews(orderId);
    return { ok: true, message: "Estado actualizado." };
  }
  return { ok: false, message: result.message, reason: result.reason };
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
