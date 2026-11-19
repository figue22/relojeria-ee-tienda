"use server";

import { getActiveProductsPage } from "@/lib/products";

export async function loadMoreProducts(params: {
  skip: number;
  take?: number;
}) {
  return getActiveProductsPage(params);
}
