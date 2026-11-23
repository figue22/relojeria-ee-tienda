import { formatCOP } from "../format.ts";

export type WhatsAppOrderLine = {
  productName: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
};

export type WhatsAppOrderInput = {
  orderId: string;
  lines: WhatsAppOrderLine[];
  subtotal: number;
  shippingCost: number;
  shippingCostConfirmed: boolean;
  total: number;
  deliveryMethod: "STORE_PICKUP" | "LOCAL_DELIVERY" | "INTERRAPIDISIMO";
  localDeliveryCity?: string | null;
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  customerCity?: string | null;
  customerDepartment?: string | null;
  observations?: string | null;
  maxLength?: number;
};

const DEFAULT_MAX_LENGTH = 1200;

function cityLabel(code?: string | null): string {
  if (!code) return "";
  const map: Record<string, string> = {
    CHINCHINA: "Chinchiná",
    MANIZALES: "Manizales",
    VILLAMARIA: "Villamaría",
  };
  return map[code] ?? code;
}

function buildLines(lines: WhatsAppOrderLine[]): string[] {
  return lines.map((line) => {
    return `- ${line.productName} (${line.colorName}) x${line.quantity} - ${formatCOP(line.unitPrice)}`;
  });
}

function buildDeliveryBlock(input: WhatsAppOrderInput): string[] {
  if (input.deliveryMethod === "STORE_PICKUP") {
    return ["Entrega: Recoger en el local (sin costo de envío)."];
  }
  if (input.deliveryMethod === "LOCAL_DELIVERY") {
    const parts = [
      `Entrega: Domicilio en ${cityLabel(input.localDeliveryCity) || "ciudad local"}.`,
    ];
    if (input.customerAddress) parts.push(`Dirección: ${input.customerAddress}.`);
    parts.push(`Costo de envío: ${formatCOP(input.shippingCost)}.`);
    parts.push(`Total: ${formatCOP(input.total)}.`);
    return parts;
  }
  const parts = ["Entrega: Interrapidísimo (costo de envío por confirmar)."];
  if (input.customerCity || input.customerDepartment) {
    parts.push(
      `Destino: ${[input.customerCity, input.customerDepartment].filter(Boolean).join(", ")}.`
    );
  }
  if (input.customerAddress) parts.push(`Dirección: ${input.customerAddress}.`);
  parts.push("Envío: por confirmar con el negocio.");
  parts.push(`Total productos: ${formatCOP(input.total)} (+ envío por confirmar).`);
  return parts;
}

function buildFullMessage(input: WhatsAppOrderInput): string {
  const parts: string[] = [];
  parts.push(`Pedido #${input.orderId}`);
  parts.push("");
  parts.push("Productos:");
  parts.push(...buildLines(input.lines));
  parts.push("");
  parts.push(`Subtotal: ${formatCOP(input.subtotal)}`);
  parts.push(...buildDeliveryBlock(input));
  parts.push("");
  parts.push("Cliente:");
  parts.push(`Nombre: ${input.customerName}`);
  parts.push(`Teléfono: ${input.customerPhone}`);
  if (input.observations) {
    parts.push(`Observaciones: ${input.observations}`);
  }
  return parts.join("\n");
}

function buildEssentialMessage(input: WhatsAppOrderInput): string {
  const parts: string[] = [];
  parts.push(`Pedido #${input.orderId}`);
  parts.push(`Cliente: ${input.customerName} - ${input.customerPhone}`);
  parts.push(`Productos: ${input.lines.length} ítem(s)`);
  if (input.deliveryMethod === "STORE_PICKUP") {
    parts.push("Entrega: Recoger en el local.");
  } else if (input.deliveryMethod === "LOCAL_DELIVERY") {
    parts.push(
      `Entrega: Domicilio ${cityLabel(input.localDeliveryCity)} - ${formatCOP(input.total)}.`
    );
  } else {
    parts.push(`Entrega: Interrapidísimo (envío por confirmar) - ${formatCOP(input.total)}.`);
  }
  if (!input.shippingCostConfirmed && input.deliveryMethod === "INTERRAPIDISIMO") {
    parts.push("Total + envío por confirmar.");
  } else {
    parts.push(`Total: ${formatCOP(input.total)}.`);
  }
  return parts.join("\n");
}

export function buildOrderWhatsAppMessage(input: WhatsAppOrderInput): string {
  const maxLength = input.maxLength ?? DEFAULT_MAX_LENGTH;
  const full = buildFullMessage(input);
  if (full.length <= maxLength) return full;

  const essential = buildEssentialMessage(input);
  if (essential.length <= maxLength) return essential;

  if (maxLength <= 1) return essential.slice(0, Math.max(0, maxLength));
  return essential.slice(0, maxLength - 1) + "…";
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = String(phoneNumber).replace(/\D+/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
