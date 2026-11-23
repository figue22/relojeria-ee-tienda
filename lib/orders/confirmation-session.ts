import { randomBytes } from "node:crypto";

const SESSION_ID_BYTES = 32;
export const ORDER_CONFIRMATION_COOKIE = "order_confirmation";

export function generateConfirmationSessionId(bytesFn: (size: number) => Uint8Array = randomBytes): string {
  return Buffer.from(bytesFn(SESSION_ID_BYTES)).toString("base64url");
}

export function getConfirmationSessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/pedido/confirmacion",
    expires: expiresAt,
  };
}

export function getConfirmationSessionExpiresAt(now: Date, paymentExpiresAt: Date): Date {
  const twoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  return twoHours < paymentExpiresAt ? twoHours : paymentExpiresAt;
}

export async function createOrderConfirmationSession(
  client: object,
  orderId: string,
  expiresAt: Date,
  id = generateConfirmationSessionId()
) {
  const db = client as unknown as { orderConfirmationSession: { create: (args: unknown) => Promise<unknown> } };
  await db.orderConfirmationSession.create({
    data: { id, orderId, expiresAt },
  });
  return id;
}

export async function getOrderIdByConfirmationSession(
  client: object,
  sessionId: string | undefined | null,
  now = new Date()
): Promise<string | null> {
  const db = client as unknown as { orderConfirmationSession: { findUnique: (args: unknown) => Promise<{ orderId: string; expiresAt: Date } | null> } };
  if (!sessionId || typeof sessionId !== "string" || sessionId.length < 20) return null;
  const session = await db.orderConfirmationSession.findUnique({
    where: { id: sessionId },
    select: { orderId: true, expiresAt: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= now.getTime()) return null;
  return session.orderId;
}
