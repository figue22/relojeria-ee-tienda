import { prisma } from "@/lib/db";
import { normalizePagination } from "@/lib/catalog";

export const CATALOG_PAGE_SIZE = 8;

export type CatalogProduct = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  brandName: string;
};

export type CatalogPage = {
  items: CatalogProduct[];
  hasMore: boolean;
  nextSkip: number;
};

export async function getActiveProductsPage(params?: {
  skip?: number;
  take?: number;
}): Promise<CatalogPage> {
  const { skip, take } = normalizePagination({
    skip: params?.skip ?? 0,
    take: params?.take,
    pageSize: CATALOG_PAGE_SIZE,
  });

  const rows = await prisma.product.findMany({
    where: { active: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take: take + 1,
    select: {
      id: true,
      name: true,
      price: true,
      imageUrl: true,
      brand: {
        select: { name: true },
      },
    },
  });

  const hasMore = rows.length > take;
  const pageRows = hasMore ? rows.slice(0, take) : rows;

  const items: CatalogProduct[] = pageRows.map((row) => ({
    id: row.id,
    name: row.name,
    price: Number(row.price),
    imageUrl: row.imageUrl,
    brandName: row.brand.name,
  }));

  return {
    items,
    hasMore,
    nextSkip: skip + items.length,
  };
}
