import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

function assertValidAmount(amount: number): void {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("INVALID_STOCK_AMOUNT");
  }
}

export async function decrementColorStock(
  client: DbClient,
  colorId: string,
  amount: number,
): Promise<boolean> {
  assertValidAmount(amount);
  const result = await client.color.updateMany({
    where: { id: colorId, stock: { gte: amount } },
    data: { stock: { decrement: amount } },
  });
  return result.count === 1;
}

export async function incrementColorStock(
  client: DbClient,
  colorId: string,
  amount: number,
): Promise<boolean> {
  assertValidAmount(amount);
  const result = await client.color.updateMany({
    where: { id: colorId },
    data: { stock: { increment: amount } },
  });
  return result.count === 1;
}
