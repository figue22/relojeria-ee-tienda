import type { DeliveryMethod, OrderStatus, Prisma, PrismaClient } from "@prisma/client";
import { getPageRange } from "../catalog.ts";
import { validateShippingGuideRegistration } from "./shipping.ts";

export const ADMIN_ORDERS_PAGE_SIZE = 20;

export const ORDER_STATUS_VALUES: OrderStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "IN_PREPARATION",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Pendiente de pago",
  PAID: "Pagado",
  IN_PREPARATION: "En preparación",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELED: "Cancelado",
};

export const ALLOWED_STATUS_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING_PAYMENT: "PAID",
  PAID: "IN_PREPARATION",
  IN_PREPARATION: "SHIPPED",
  SHIPPED: "DELIVERED",
};

export type AdminOrderListItem = {
  id: string;
  customerName: string;
  createdAt: Date;
  deliveryMethod: "STORE_PICKUP" | "LOCAL_DELIVERY" | "INTERRAPIDISIMO";
  totalAmount: number;
  shippingCostConfirmed: boolean;
  status: OrderStatus;
  paymentExpiresAt: Date;
};

export type AdminOrderListResult = {
  items: AdminOrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
  status: OrderStatus | null;
  counts: Record<OrderStatus, number>;
  pendingPaymentCount: number;
};

export type AdminOrderDetail = {
  id: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  customerCity: string | null;
  customerDepartment: string | null;
  customerEmail: string | null;
  observations: string | null;
  deliveryMethod: "STORE_PICKUP" | "LOCAL_DELIVERY" | "INTERRAPIDISIMO";
  shippingGuide: string | null;
  shippingCost: number;
  shippingCostConfirmed: boolean;
  totalAmount: number;
  paymentExpiresAt: Date;
  createdAt: Date;
  paidAt: Date | null;
  paidByAdminId: string | null;
  inPreparationAt: Date | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  canceledAt: Date | null;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    productName: string;
    colorName: string;
    imageUrl: string | null;
  }>;
};

export type AdminOrderActionReason =
  | "not_found"
  | "invalid_transition"
  | "conflict"
  | "invalid_shipping_cost"
  | "invalid_guide"
  | "guide_not_allowed"
  | "already_applied"
  | "cannot_modify";

export type AdminOrderActionResult =
  | { ok: true }
  | {
      ok: false;
      reason: AdminOrderActionReason;
      message: string;
      currentStatus?: OrderStatus;
    };

function emptyCounts(): Record<OrderStatus, number> {
  return {
    PENDING_PAYMENT: 0,
    PAID: 0,
    IN_PREPARATION: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELED: 0,
  };
}

export function isValidOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUS_VALUES as string[]).includes(value);
}

export function getOrderRemainingMs(paymentExpiresAt: Date, now: Date | number): number {
  const nowMs = typeof now === "number" ? now : now.getTime();
  return paymentExpiresAt.getTime() - nowMs;
}

export function isOrderPaymentExpired(paymentExpiresAt: Date, now: Date | number): boolean {
  return getOrderRemainingMs(paymentExpiresAt, now) <= 0;
}

export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return "Vencido";
  const totalMinutes = Math.ceil(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `Vence en ${minutes} min`;
  if (minutes === 0) return `Vence en ${hours} h`;
  return `Vence en ${hours} h ${minutes} min`;
}

export function getAllowedNextStatus(status: OrderStatus): OrderStatus | null {
  return ALLOWED_STATUS_TRANSITIONS[status] ?? null;
}

export function canAdvanceToStatus(current: OrderStatus, next: OrderStatus): boolean {
  return getAllowedNextStatus(current) === next;
}

export function getStatusTimestampField(
  status: OrderStatus,
): "paidAt" | "inPreparationAt" | "shippedAt" | "deliveredAt" | "canceledAt" | null {
  switch (status) {
    case "PAID":
      return "paidAt";
    case "IN_PREPARATION":
      return "inPreparationAt";
    case "SHIPPED":
      return "shippedAt";
    case "DELIVERED":
      return "deliveredAt";
    case "CANCELED":
      return "canceledAt";
    default:
      return null;
  }
}

export function isOrderModifiable(status: OrderStatus): boolean {
  return status !== "CANCELED" && status !== "DELIVERED";
}

export function resolveOrderItemImageUrl(
  snapshot: unknown,
  current: unknown,
): string | null {
  const snapshotUrl = typeof snapshot === "string" ? snapshot.trim() : "";
  if (snapshotUrl) return snapshotUrl;
  const currentUrl = typeof current === "string" ? current.trim() : "";
  return currentUrl || null;
}

export function normalizeAdminOrderQuery(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export function buildAdminOrderWhere(params: {
  status?: OrderStatus | null;
  q?: string;
}): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if (params.status) where.status = params.status;
  const q = normalizeAdminOrderQuery(params.q);
  if (q) {
    where.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerPhone: { contains: q } },
    ];
  }
  return where;
}

export async function countPendingPaymentOrders(db: PrismaClient): Promise<number> {
  return db.order.count({ where: { status: "PENDING_PAYMENT" } });
}

export async function listAdminOrders(
  db: PrismaClient,
  params?: { q?: string; status?: unknown; page?: number; pageSize?: number },
): Promise<AdminOrderListResult> {
  const query = normalizeAdminOrderQuery(params?.q);
  const status = isValidOrderStatus(params?.status) ? params.status : null;
  const pageSize =
    typeof params?.pageSize === "number" && params.pageSize > 0
      ? Math.floor(params.pageSize)
      : ADMIN_ORDERS_PAGE_SIZE;
  const requestedPage =
    typeof params?.page === "number" && Number.isFinite(params.page) ? Math.floor(params.page) : 1;
  const page = Math.max(1, requestedPage);
  const where = buildAdminOrderWhere({ status, q: query });
  const countWhere = buildAdminOrderWhere({ q: query });

  const [total, grouped, pendingPaymentCount] = await Promise.all([
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], where: countWhere, _count: { _all: true } }),
    db.order.count({ where: { status: "PENDING_PAYMENT" } }),
  ]);

  const counts = emptyCounts();
  for (const row of grouped) {
    counts[row.status] = row._count._all;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const { skip, take } = getPageRange({ page: safePage, pageSize });

  const rows = await db.order.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: {
      id: true,
      customerName: true,
      createdAt: true,
      deliveryMethod: true,
      totalAmount: true,
      shippingCostConfirmed: true,
      status: true,
      paymentExpiresAt: true,
    },
  });

  return {
    items: rows.map((row) => ({
      ...row,
      totalAmount: Number(row.totalAmount),
    })),
    total,
    page: safePage,
    pageSize,
    totalPages,
    query,
    status,
    counts,
    pendingPaymentCount,
  };
}

export async function getAdminOrderDetail(
  db: PrismaClient,
  orderId: string,
): Promise<AdminOrderDetail | null> {
  const row = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          quantity: true,
          unitPrice: true,
          imageUrl: true,
          product: { select: { name: true, imageUrl: true } },
          color: { select: { name: true } },
        },
      },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerAddress: row.customerAddress,
    customerCity: row.customerCity,
    customerDepartment: row.customerDepartment,
    customerEmail: row.customerEmail,
    observations: row.observations,
    deliveryMethod: row.deliveryMethod,
    shippingGuide: row.shippingGuide,
    shippingCost: Number(row.shippingCost),
    shippingCostConfirmed: row.shippingCostConfirmed,
    totalAmount: Number(row.totalAmount),
    paymentExpiresAt: row.paymentExpiresAt,
    createdAt: row.createdAt,
    paidAt: row.paidAt,
    paidByAdminId: row.paidByAdminId,
    inPreparationAt: row.inPreparationAt,
    shippedAt: row.shippedAt,
    deliveredAt: row.deliveredAt,
    canceledAt: row.canceledAt,
    items: row.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      productName: item.product.name,
      colorName: item.color.name,
      imageUrl: resolveOrderItemImageUrl(item.imageUrl, item.product.imageUrl),
    })),
  };
}

function conflictResult(currentStatus?: OrderStatus): AdminOrderActionResult {
  return {
    ok: false,
    reason: "conflict",
    currentStatus,
    message:
      "El pedido cambió desde tu última vista. Actualiza la página para ver el estado actual.",
  };
}

export function parseShippingCostInput(value: unknown): number | null {
  if (typeof value === "number") {
    if (Number.isInteger(value) && value >= 0) return value;
    return null;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export function calculateOrderTotal(
  items: Array<{ unitPrice: number; quantity: number }>,
  shippingCost: number,
): number {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return subtotal + shippingCost;
}

export async function markOrderAsPaid(
  db: PrismaClient,
  params: { orderId: string; adminId: string; shippingCostInput?: unknown; now?: Date },
): Promise<AdminOrderActionResult> {
  const now = params.now ?? new Date();
  const existing = await db.order.findUnique({
    where: { id: params.orderId },
    select: {
      id: true,
      status: true,
      shippingCostConfirmed: true,
      shippingCost: true,
      totalAmount: true,
      items: { select: { unitPrice: true, quantity: true } },
    },
  });
  if (!existing) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
  if (existing.status === "CANCELED") {
    return { ok: false, reason: "cannot_modify", currentStatus: existing.status, message: "Un pedido cancelado no se puede marcar como pagado." };
  }
  if (existing.status !== "PENDING_PAYMENT") {
    if (existing.status === "PAID") {
      return { ok: false, reason: "already_applied", currentStatus: existing.status, message: "Este pedido ya está marcado como pagado." };
    }
    return { ok: false, reason: "invalid_transition", currentStatus: existing.status, message: "Solo se puede marcar como pagado un pedido pendiente de pago." };
  }

  let shippingCost = Number(existing.shippingCost);
  let shippingCostConfirmed = existing.shippingCostConfirmed;
  let totalAmount = Number(existing.totalAmount);

  if (!existing.shippingCostConfirmed) {
    const parsedShipping = parseShippingCostInput(params.shippingCostInput);
    if (parsedShipping === null) {
      return {
        ok: false,
        reason: "invalid_shipping_cost",
        currentStatus: existing.status,
        message: "Ingresa el costo de envío antes de marcar el pedido como pagado.",
      };
    }
    shippingCost = parsedShipping;
    shippingCostConfirmed = true;
    totalAmount = calculateOrderTotal(
      existing.items.map((i) => ({ unitPrice: Number(i.unitPrice), quantity: i.quantity })),
      shippingCost,
    );
  }

  const updated = await db.order.updateMany({
    where: { id: params.orderId, status: "PENDING_PAYMENT" },
    data: {
      status: "PAID",
      paidAt: now,
      paidByAdminId: params.adminId,
      shippingCost,
      shippingCostConfirmed,
      totalAmount,
    },
  });
  if (updated.count !== 1) {
    const current = await db.order.findUnique({ where: { id: params.orderId }, select: { status: true } });
    if (!current) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
    if (current.status === "PAID") {
      return { ok: false, reason: "already_applied", currentStatus: current.status, message: "Este pedido ya está marcado como pagado." };
    }
    return conflictResult(current.status);
  }
  return { ok: true };
}

export async function advanceAdminOrderStatus(
  db: PrismaClient,
  params: { orderId: string; nextStatus: OrderStatus; now?: Date },
): Promise<AdminOrderActionResult> {
  const now = params.now ?? new Date();
  const existing = await db.order.findUnique({
    where: { id: params.orderId },
    select: { status: true, deliveryMethod: true, shippingGuide: true },
  });
  if (!existing) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
  if (params.nextStatus === "CANCELED") {
    return { ok: false, reason: "invalid_transition", currentStatus: existing.status, message: "Usa la acción de cancelar pedido." };
  }
  const expectedCurrent = (Object.entries(ALLOWED_STATUS_TRANSITIONS) as Array<[OrderStatus, OrderStatus]>)
    .find(([, next]) => next === params.nextStatus)?.[0];
  if (!expectedCurrent) {
    return { ok: false, reason: "invalid_transition", currentStatus: existing.status, message: "Transición de estado no válida." };
  }
  if (existing.status !== expectedCurrent) {
    if (existing.status === params.nextStatus) {
      return { ok: false, reason: "already_applied", currentStatus: existing.status, message: "Este cambio de estado ya fue aplicado." };
    }
    return { ok: false, reason: "invalid_transition", currentStatus: existing.status, message: "No se puede aplicar esta transición desde el estado actual." };
  }
  if (existing.status === "CANCELED" || existing.status === "DELIVERED") {
    return { ok: false, reason: "cannot_modify", currentStatus: existing.status, message: "Este pedido no se puede modificar." };
  }
  if (
    params.nextStatus === "SHIPPED" &&
    existing.deliveryMethod === "INTERRAPIDISIMO" &&
    !existing.shippingGuide?.trim()
  ) {
    return {
      ok: false,
      reason: "invalid_guide",
      currentStatus: existing.status,
      message: "Este pedido requiere registrar la guía de Interrapidísimo antes de marcarlo como enviado.",
    };
  }

  const timestampField = getStatusTimestampField(params.nextStatus);
  const data: Prisma.OrderUpdateManyMutationInput = { status: params.nextStatus };
  if (timestampField) {
    (data as Record<string, unknown>)[timestampField] = now;
  }

  const updated = await db.order.updateMany({
    where: { id: params.orderId, status: expectedCurrent },
    data,
  });
  if (updated.count !== 1) {
    const current = await db.order.findUnique({ where: { id: params.orderId }, select: { status: true } });
    if (!current) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
    if (current.status === params.nextStatus) {
      return { ok: false, reason: "already_applied", currentStatus: current.status, message: "Este cambio de estado ya fue aplicado." };
    }
    return conflictResult(current.status);
  }
  return { ok: true };
}

export type ShippingRecordOrder = {
  id: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  customerCity: string | null;
  customerDepartment: string | null;
  deliveryMethod: DeliveryMethod;
  shippingGuide: string | null;
  shippedAt: Date | null;
};

export type RecordShippingResult =
  | { ok: true; transitioned: boolean; order: ShippingRecordOrder }
  | {
      ok: false;
      reason: AdminOrderActionReason;
      message: string;
      currentStatus?: OrderStatus;
    };

export async function recordShippingRegistration(
  db: PrismaClient,
  params: { orderId: string; guide?: unknown; now?: Date },
): Promise<RecordShippingResult> {
  const existing = await db.order.findUnique({
    where: { id: params.orderId },
    select: {
      status: true,
      deliveryMethod: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      customerCity: true,
      customerDepartment: true,
      shippedAt: true,
    },
  });
  if (!existing) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
  if (existing.status === "CANCELED" || existing.status === "DELIVERED") {
    return {
      ok: false,
      reason: "cannot_modify",
      currentStatus: existing.status,
      message: "Este pedido ya no se puede modificar.",
    };
  }
  if (existing.status !== "IN_PREPARATION" && existing.status !== "SHIPPED") {
    return {
      ok: false,
      reason: "invalid_transition",
      currentStatus: existing.status,
      message: "Solo se puede registrar el despacho en preparación o enviado.",
    };
  }

  const validation = validateShippingGuideRegistration({
    deliveryMethod: existing.deliveryMethod,
    guide: params.guide,
  });
  if (!validation.ok) {
    return { ok: false, reason: validation.reason, message: validation.message };
  }

  const transitioned = existing.status === "IN_PREPARATION";
  const now = params.now ?? new Date();
  const data: Prisma.OrderUpdateManyMutationInput = {
    shippingGuide: validation.value.shippingGuide,
  };
  if (transitioned) {
    data.status = "SHIPPED";
    data.shippedAt = now;
  }

  const updated = await db.order.updateMany({
    where: { id: params.orderId, status: existing.status },
    data,
  });
  if (updated.count !== 1) {
    const current = await db.order.findUnique({
      where: { id: params.orderId },
      select: { status: true },
    });
    if (!current) return { ok: false, reason: "not_found", message: "Pedido no encontrado." };
    if (current.status === existing.status) {
      return { ok: false, reason: "conflict", currentStatus: current.status, message: "No se pudo guardar. Intenta de nuevo." };
    }
    return {
      ok: false,
      reason: "conflict",
      currentStatus: current.status,
      message: "El pedido cambió desde tu última vista. Actualiza la página para ver el estado actual.",
    };
  }

  return {
    ok: true,
    transitioned,
    order: {
      id: params.orderId,
      status: transitioned ? "SHIPPED" : existing.status,
      customerName: existing.customerName,
      customerPhone: existing.customerPhone,
      customerEmail: existing.customerEmail,
      customerCity: existing.customerCity,
      customerDepartment: existing.customerDepartment,
      deliveryMethod: existing.deliveryMethod,
      shippingGuide: validation.value.shippingGuide,
      shippedAt: transitioned ? now : existing.shippedAt,
    },
  };
}

export async function cancelAdminOrder(
  db: PrismaClient,
  params: { orderId: string; now?: Date },
): Promise<AdminOrderActionResult> {
  const now = params.now ?? new Date();
  try {
    const result = await db.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: params.orderId },
        select: { id: true, status: true },
      });
      if (!existing) return { ok: false as const, reason: "not_found" as const, message: "Pedido no encontrado." };
      if (existing.status === "CANCELED") {
        return { ok: false as const, reason: "already_applied" as const, currentStatus: existing.status, message: "Este pedido ya fue cancelado." };
      }
      if (existing.status !== "PENDING_PAYMENT") {
        return { ok: false as const, reason: "invalid_transition" as const, currentStatus: existing.status, message: "Solo se pueden cancelar pedidos pendientes de pago." };
      }

      const claimed = await tx.order.updateMany({
        where: { id: params.orderId, status: "PENDING_PAYMENT" },
        data: { status: "CANCELED", canceledAt: now },
      });
      if (claimed.count !== 1) {
        const current = await tx.order.findUnique({ where: { id: params.orderId }, select: { status: true } });
        if (!current) return { ok: false as const, reason: "not_found" as const, message: "Pedido no encontrado." };
        if (current.status === "CANCELED") {
          return { ok: false as const, reason: "already_applied" as const, currentStatus: current.status, message: "Este pedido ya fue cancelado." };
        }
        return conflictResult(current.status);
      }

      const items = await tx.orderItem.findMany({
        where: { orderId: params.orderId },
        select: { colorId: true, quantity: true },
      });
      for (const item of items) {
        await tx.color.update({
          where: { id: item.colorId },
          data: { stock: { increment: item.quantity } },
        });
      }
      return { ok: true as const };
    });
    return result;
  } catch {
    return { ok: false, reason: "conflict", message: "No se pudo cancelar el pedido. Intenta de nuevo." };
  }
}
