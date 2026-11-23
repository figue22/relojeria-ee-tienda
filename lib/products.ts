import { prisma } from "./db.ts";
import { normalizeCatalogFilters, normalizePagination } from "./catalog.ts";
import type { CatalogFiltersInput } from "./catalog.ts";

export const CATALOG_PAGE_SIZE = 8;

export type CatalogProduct = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  brandName: string;
  isOutOfStock: boolean;
};

export type CatalogPage = {
  items: CatalogProduct[];
  hasMore: boolean;
  nextSkip: number;
};

export type ProductDetailColor = {
  id: string;
  name: string;
  stock: number;
};

export type ProductDetail = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string;
  brandName: string;
  colors: ProductDetailColor[];
};

export type CatalogFilterOptions = {
  brands: Array<{ id: string; name: string }>;
  colors: string[];
};

export async function getCatalogFilterOptions(): Promise<CatalogFilterOptions> {
  const [brands, colorRows] = await Promise.all([
    prisma.brand.findMany({
      where: { products: { some: { active: true } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.color.findMany({
      where: { product: { active: true } },
      select: { name: true },
      distinct: ["name"],
    }),
  ]);

  const seen = new Set<string>();
  const colors: string[] = [];
  for (const row of colorRows) {
    const name = row.name.trim();
    if (!name) continue;
    const key = name.toLocaleLowerCase("es-CO");
    if (seen.has(key)) continue;
    seen.add(key);
    colors.push(name);
  }
  colors.sort((a, b) => a.localeCompare(b, "es-CO", { sensitivity: "base" }));

  return { brands, colors };
}

export async function getActiveProductsPage(params?: {
  skip?: number;
  take?: number;
  filters?: CatalogFiltersInput;
}): Promise<CatalogPage> {
  const { skip, take } = normalizePagination({
    skip: params?.skip ?? 0,
    take: params?.take,
    pageSize: CATALOG_PAGE_SIZE,
  });
  const filters = normalizeCatalogFilters(params?.filters);
  const where: {
    active: boolean;
    brandId?: string;
    colors?: { some: { name: string } };
    AND?: Array<{
      OR: Array<
        | { name: { contains: string; mode: "insensitive" } }
        | { brand: { name: { contains: string; mode: "insensitive" } } }
      >;
    }>;
  } = { active: true };

  if (filters.q) {
    where.AND = [
      {
        OR: [
          { name: { contains: filters.q, mode: "insensitive" } },
          { brand: { name: { contains: filters.q, mode: "insensitive" } } },
        ],
      },
    ];
  }
  if (filters.brandId) where.brandId = filters.brandId;
  if (filters.color) where.colors = { some: { name: filters.color } };

  const rows = await prisma.product.findMany({
    where,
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
      colors: {
        select: { stock: true },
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
    isOutOfStock:
      row.colors.length === 0 || row.colors.every((c) => c.stock <= 0),
  }));

  return {
    items,
    hasMore,
    nextSkip: skip + items.length,
  };
}

export async function getActiveProductDetailById(
  id: string
): Promise<ProductDetail | null> {
  const row = await prisma.product.findFirst({
    where: { id, active: true },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      imageUrl: true,
      brand: {
        select: { name: true },
      },
      colors: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          name: true,
          stock: true,
        },
      },
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    imageUrl: row.imageUrl,
    brandName: row.brand.name,
    colors: row.colors,
  };
}
