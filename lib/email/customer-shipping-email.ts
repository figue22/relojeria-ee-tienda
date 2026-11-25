export type CustomerShippingEmailInput = {
  orderId: string;
  customerEmail: string | null;
  deliveryLabel: string;
  shippingGuide: string | null;
};

export type CustomerShippingEmailResult =
  | { sent: true }
  | { sent: false; reason: "missing_config" | "missing_recipient" | "send_failed" };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildCustomerShippingEmail(input: CustomerShippingEmailInput) {
  const shortId = input.orderId.slice(0, 8).toUpperCase();
  const guideLine = input.shippingGuide ? `Guía: ${input.shippingGuide}` : null;
  const subject = `Tu pedido ${shortId} fue enviado - Relojeria EE`;
  const text = [
    `Hola,`,
    `Tu pedido ${shortId} fue enviado.`,
    `Entrega: ${input.deliveryLabel}`,
    ...(guideLine ? [guideLine] : []),
    "Gracias por comprar en Relojeria EE.",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.4;color:#111;max-width:640px">
  <h2 style="margin:0 0 12px">Pedido ${escapeHtml(shortId)} enviado</h2>
  <p>Hola,</p>
  <p>Tu pedido <strong>${escapeHtml(shortId)}</strong> fue enviado.</p>
  <p><strong>Entrega:</strong> ${escapeHtml(input.deliveryLabel)}</p>
  ${guideLine ? `<p><strong>Guía:</strong> ${escapeHtml(guideLine.replace("Guía: ", ""))}</p>` : ""}
  <p>Gracias por comprar en Relojeria EE.</p>
</div>`;
  return { subject, text, html };
}

export async function sendCustomerShippingEmail(
  input: CustomerShippingEmailInput,
  deps?: {
    apiKey?: string;
    from?: string;
    fetchFn?: typeof fetch;
  }
): Promise<CustomerShippingEmailResult> {
  const apiKey = deps?.apiKey ?? process.env.RESEND_API_KEY;
  const from = deps?.from ?? process.env.CUSTOMER_EMAIL_FROM;
  if (!apiKey || !from) return { sent: false, reason: "missing_config" };
  if (!input.customerEmail) return { sent: false, reason: "missing_recipient" };

  const { subject, text, html } = buildCustomerShippingEmail(input);
  const fetchFn = deps?.fetchFn ?? fetch;
  try {
    const res = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.customerEmail],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      console.warn("customer shipping email failed", { orderId: input.orderId, status: res.status });
      return { sent: false, reason: "send_failed" };
    }
    return { sent: true };
  } catch {
    console.warn("customer shipping email failed", { orderId: input.orderId });
    return { sent: false, reason: "send_failed" };
  }
}
