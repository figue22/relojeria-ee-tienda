import { formatCOP } from "../format.ts";

export type AdminBackupOrderLine = {
  productName: string;
  colorName: string;
  quantity: number;
  unitPrice: number;
};

export type AdminBackupEmailInput = {
  orderId: string;
  customerName: string;
  customerPhone: string;
  deliveryLabel: string;
  lines: AdminBackupOrderLine[];
  total: number;
  adminOrderUrl: string;
};

export type AdminBackupEmailResult =
  | { sent: true }
  | { sent: false; reason: "missing_config" | "send_failed" };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildAdminOrderBackupEmail(input: AdminBackupEmailInput) {
  const subject = `Nuevo pedido ${input.orderId} - Relojeria EE`;
  const textLines = [
    `Nuevo pedido ${input.orderId}`,
    `Cliente: ${input.customerName}`,
    `Teléfono: ${input.customerPhone}`,
    `Entrega: ${input.deliveryLabel}`,
    "Productos:",
    ...input.lines.map(
      (l) => `- ${l.productName} (${l.colorName}) x${l.quantity} - ${formatCOP(l.unitPrice)}`
    ),
    `Total: ${formatCOP(input.total)}`,
    `Detalle admin: ${input.adminOrderUrl}`,
  ];
  const htmlItems = input.lines
    .map(
      (l) =>
        `<li>${escapeHtml(l.productName)} (${escapeHtml(l.colorName)}) x${l.quantity} - ${escapeHtml(formatCOP(l.unitPrice))}</li>`
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.4;color:#111;max-width:640px">
  <h2 style="margin:0 0 12px">Nuevo pedido ${escapeHtml(input.orderId)}</h2>
  <p><strong>Cliente:</strong> ${escapeHtml(input.customerName)}</p>
  <p><strong>Teléfono:</strong> ${escapeHtml(input.customerPhone)}</p>
  <p><strong>Entrega:</strong> ${escapeHtml(input.deliveryLabel)}</p>
  <p><strong>Productos:</strong></p>
  <ul>${htmlItems}</ul>
  <p><strong>Total:</strong> ${escapeHtml(formatCOP(input.total))}</p>
  <p><a href="${escapeHtml(input.adminOrderUrl)}">Ver detalle en admin</a></p>
</div>`;
  return { subject, text: textLines.join("\n"), html };
}

export function getDeliveryLabel(input: {
  deliveryMethod: "STORE_PICKUP" | "LOCAL_DELIVERY" | "INTERRAPIDISIMO";
  localDeliveryCity?: string | null;
  customerCity?: string | null;
  customerDepartment?: string | null;
}): string {
  if (input.deliveryMethod === "STORE_PICKUP") return "Recoger en el local";
  if (input.deliveryMethod === "LOCAL_DELIVERY") {
    const map: Record<string, string> = {
      CHINCHINA: "Chinchiná",
      MANIZALES: "Manizales",
      VILLAMARIA: "Villamaría",
    };
    return `Domicilio local - ${map[input.localDeliveryCity ?? ""] ?? input.localDeliveryCity ?? ""}`;
  }
  const dest = [input.customerCity, input.customerDepartment].filter(Boolean).join(", ");
  return dest ? `Interrapidísimo - ${dest}` : "Interrapidísimo";
}

export async function sendAdminOrderBackupEmail(
  input: AdminBackupEmailInput,
  deps?: {
    apiKey?: string;
    to?: string;
    fetchFn?: typeof fetch;
  }
): Promise<AdminBackupEmailResult> {
  const apiKey = deps?.apiKey ?? process.env.RESEND_API_KEY;
  const to = deps?.to ?? process.env.ADMIN_NOTIFICATION_EMAIL;
  if (!apiKey || !to) return { sent: false, reason: "missing_config" };

  const { subject, text, html } = buildAdminOrderBackupEmail(input);
  const fetchFn = deps?.fetchFn ?? fetch;
  try {
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Relojeria EE <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      console.warn("admin backup email failed", { orderId: input.orderId, status: res.status });
      return { sent: false, reason: "send_failed" };
    }
    return { sent: true };
  } catch {
    console.warn("admin backup email failed", { orderId: input.orderId });
    return { sent: false, reason: "send_failed" };
  }
}
