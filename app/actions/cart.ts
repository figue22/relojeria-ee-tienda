"use server";

import { prisma } from "@/lib/db";

export type CartVariantState = {
  colorId: string;
  available: boolean;
  stock: number;
  reason?: "not_found" | "inactive" | "out_of_stock";
  colorName?: string;
  productId?: string;
  productName?: string;
  brandName?: string;
  imageUrl?: string;
  price?: number;
};

export async function getCartVariants(
  colorIds: string[]
): Promise<Record<string, CartVariantState>> {
  const uniqueIds = Array.from(
    new Set(colorIds.filter((id) => typeof id === "string" && id.length > 0))
  );
  if (uniqueIds.length === 0) return {};

  const rows = await prisma.color.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      name: true,
      stock: true,
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          imageUrl: true,
          active: true,
          brand: { select: { name: true } },
        },
      },
    },
  });

  const byId = new Map(rows.map((row) => [row.id, row]));
  const result: Record<string, CartVariantState> = {};

  for (const id of uniqueIds) {
    const row = byId.get(id);
    if (!row) {
      result[id] = { colorId: id, available: false, stock: 0, reason: "not_found" };
      continue;
    }
    const base = {
      colorId: row.id,
      stock: row.stock,
      colorName: row.name,
      productId: row.product.id,
      productName: row.product.name,
      brandName: row.product.brand.name,
      imageUrl: row.product.imageUrl,
      price: Number(row.product.price),
    };
    if (!row.product.active) {
      result[id] = { ...base, available: false, reason: "inactive" };
      continue;
    }
    if (row.stock <= 0) {
      result[id] = { ...base, available: false, reason: "out_of_stock" };
      continue;
    }
    result[id] = { ...base, available: true };
  }

  return result;
}
