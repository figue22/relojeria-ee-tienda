"use server";

import type { CatalogFiltersInput } from "@/lib/catalog";
import { getActiveProductsPage } from "@/lib/products";

export async function loadMoreProducts(params: {
  skip: number;
  take?: number;
  filters?: CatalogFiltersInput;
}) {
  return getActiveProductsPage(params);
}
