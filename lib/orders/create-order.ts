import type { DeliveryMethod, PrismaClient } from "@prisma/client";
import { decrementColorStock } from "../stock.ts";
import { getDeliveryQuote, type DeliverySelection } from "../delivery.ts";
import type { NormalizedCheckout } from "../checkout/validation.ts";
// session created in action layer

export type CartOrderItemInput = {
  colorId: string;
  quantity: number;
};

export type CartAdjustment = {
  colorId: string;
  quantity: number;
};

export type CreatedOrderLine = {
  productName: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
};

export type CreateOrderResult =
  | {
      ok: true;
      orderId: string;
      subtotal: number;
      shippingCost: number;
      shippingCostConfirmed: boolean;
      total: number;
      paymentExpiresAt: Date;
      lines: CreatedOrderLine[];
    }
  | {
      ok: false;
      reason: "cart_empty" | "invalid_checkout" | "invalid_delivery" | "cart_adjustments" | "stock_conflict";
      adjustedItems?: CartAdjustment[];
      message?: string;
    };

const DEFAULT_PAYMENT_TIMEOUT_HOURS = 3;

export function calculatePaymentExpiresAt(now: Date | number, hours: number): Date {
  const ms = typeof now === "number" ? now : now.getTime();
  return new Date(ms + hours * 60 * 60 * 1000);
}

function normalizeCartItems(items: CartOrderItemInput[]): CartOrderItemInput[] {
  const byId = new Map<string, number>();
  for (const item of items) {
    if (!item || typeof item.colorId !== "string" || !item.colorId) continue;
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    byId.set(item.colorId, (byId.get(item.colorId) ?? 0) + qty);
  }
  return Array.from(byId.entries()).map(([colorId, quantity]) => ({ colorId, quantity }));
}

type VariantRow = {
  id: string;
  name: string;
  stock: number;
  product: {
    id: string;
    name: string;
    active: boolean;
    price: unknown;
    imageUrl: string | null;
  };
};

function computeSubtotalAndAdjustments(
  items: CartOrderItemInput[],
  rowsById: Map<string, VariantRow>
): {
  adjustedItems: CartAdjustment[];
  hasIssue: boolean;
  pricedLines: Array<{
    colorId: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    imageUrl: string | null;
  }>;
  subtotal: number;
} {
  const adjustedItems: CartAdjustment[] = [];
  const pricedLines: Array<{
    colorId: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    imageUrl: string | null;
  }> = [];
  let hasIssue = false;
  let subtotal = 0;

  for (const item of items) {
    const row = rowsById.get(item.colorId);
    if (!row || !row.product.active || row.stock <= 0) {
      hasIssue = true;
      continue;
    }
    const availableQty = Math.min(item.quantity, row.stock);
    if (availableQty <= 0) {
      hasIssue = true;
      continue;
    }
    if (availableQty !== item.quantity) {
      hasIssue = true;
    }
    adjustedItems.push({ colorId: item.colorId, quantity: availableQty });
    const unitPrice = Number(row.product.price);
    pricedLines.push({
      colorId: row.id,
      productId: row.product.id,
      quantity: availableQty,
      unitPrice,
      imageUrl: row.product.imageUrl ?? null,
    });
    subtotal += unitPrice * availableQty;
  }

  // also detect if any requested id missing means issue already set; adjusted excludes missing
  return { adjustedItems, hasIssue, pricedLines, subtotal };
}

class StockConflictError extends Error {
  constructor() {
    super("STOCK_CONFLICT");
    this.name = "StockConflictError";
  }
}

export async function createOrderFromCart(
  client: PrismaClient,
  params: {
    cartItems: CartOrderItemInput[];
    checkout: NormalizedCheckout;
    now: Date | number;
    paymentTimeoutHours?: number;
  }
): Promise<CreateOrderResult> {
  const nowDate = typeof params.now === "number" ? new Date(params.now) : params.now;
  const paymentTimeoutHours = params.paymentTimeoutHours ?? DEFAULT_PAYMENT_TIMEOUT_HOURS;

  const items = normalizeCartItems(params.cartItems);
  if (items.length === 0) {
    return { ok: false, reason: "cart_empty", message: "Tu carrito está vacío." };
  }
  if (params.checkout.dataConsentAccepted !== true) {
    return {
      ok: false,
      reason: "invalid_checkout",
      message: "Debes aceptar la política de tratamiento de datos.",
    };
  }

  const colorIds = items.map((i) => i.colorId);
  const rows = await client.color.findMany({
    where: { id: { in: colorIds } },
    select: {
      id: true,
      name: true,
      stock: true,
      product: { select: { id: true, name: true, active: true, price: true, imageUrl: true } },
    },
  });
  const rowsById = new Map<string, VariantRow>(rows.map((r) => [r.id, r as VariantRow]));

  const initial = computeSubtotalAndAdjustments(items, rowsById);
  if (initial.hasIssue || initial.pricedLines.length !== items.length) {
    return {
      ok: false,
      reason: "cart_adjustments",
      adjustedItems: initial.adjustedItems,
      message: "Algunos productos cambiaron. Revisa tu carrito e intenta de nuevo.",
    };
  }

  const quoteResult = getDeliveryQuote(
    initial.subtotal,
    params.checkout.delivery as DeliverySelection
  );
  if (!quoteResult.ok) {
    return { ok: false, reason: "invalid_delivery", message: "La forma de entrega no es válida." };
  }
  const quote = quoteResult.quote;

  const paymentExpiresAt = calculatePaymentExpiresAt(nowDate, paymentTimeoutHours);

  try {
    const orderId = await client.$transaction(async (tx) => {
      const sorted = [...initial.pricedLines].sort((a, b) => a.colorId.localeCompare(b.colorId));
      for (const line of sorted) {
        const ok = await decrementColorStock(tx, line.colorId, line.quantity);
        if (!ok) {
          throw new StockConflictError();
        }
      }

      const deliveryCity =
        params.checkout.delivery.method === "LOCAL_DELIVERY"
          ? params.checkout.delivery.city
          : params.checkout.customerCity;

      const order = await tx.order.create({
        data: {
          status: "PENDING_PAYMENT",
          customerName: params.checkout.customerName,
          customerPhone: params.checkout.customerPhone,
          customerAddress: params.checkout.customerAddress,
          customerCity: deliveryCity,
          customerDepartment: params.checkout.customerDepartment,
          customerEmail: params.checkout.customerEmail,
          observations: params.checkout.observations,
          deliveryMethod: params.checkout.delivery.method as DeliveryMethod,
          shippingCost: quote.shippingCost,
          shippingCostConfirmed: quote.shippingCostConfirmed,
          totalAmount: quote.total,
          dataConsentAcceptedAt: nowDate,
          paymentExpiresAt,
          items: {
            create: sorted.map((line) => ({
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              imageUrl: line.imageUrl,
              colorId: line.colorId,
              productId: line.productId,
            })),
          },
        },
        select: { id: true },
      });
      return order.id;
    });

    const lines: CreatedOrderLine[] = [...initial.pricedLines]
      .sort((a, b) => a.colorId.localeCompare(b.colorId))
      .map((line) => {
        const row = rowsById.get(line.colorId)!;
        return {
          productName: row.product.name,
          colorName: row.name,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
        };
      });

    return {
      ok: true,
      orderId,
      subtotal: initial.subtotal,
      shippingCost: quote.shippingCost,
      shippingCostConfirmed: quote.shippingCostConfirmed,
      total: quote.total,
      paymentExpiresAt,
      lines,
    };
  } catch (err) {
    if (err instanceof StockConflictError) {
      const freshRows = await client.color.findMany({
        where: { id: { in: colorIds } },
        select: {
          id: true,
          name: true,
          stock: true,
          product: { select: { id: true, name: true, active: true, price: true, imageUrl: true } },
        },
      });
      const freshById = new Map<string, VariantRow>(freshRows.map((r) => [r.id, r as VariantRow]));
      const fresh = computeSubtotalAndAdjustments(items, freshById);
      return {
        ok: false,
        reason: "stock_conflict",
        adjustedItems: fresh.adjustedItems,
        message: "Algunos productos cambiaron. Revisa tu carrito e intenta de nuevo.",
      };
    }
    throw err;
  }
}
