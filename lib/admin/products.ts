import { prisma } from "@/lib/db";
import { getPageRange } from "@/lib/catalog";

export const ADMIN_PRODUCTS_PAGE_SIZE = 10;

export type AdminProductListItem = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  active: boolean;
  brandName: string;
};

export type AdminProductListResult = {
  items: AdminProductListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
};

export async function listAdminProducts(params?: {
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<AdminProductListResult> {
  const query = typeof params?.q === "string" ? params.q.trim() : "";
  const pageSize =
    typeof params?.pageSize === "number" && params.pageSize > 0
      ? Math.floor(params.pageSize)
      : ADMIN_PRODUCTS_PAGE_SIZE;
  const requestedPage =
    typeof params?.page === "number" ? Math.floor(params.page) : 1;
  const page = Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1);

  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" as const } },
          { brand: { name: { contains: query, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const total = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const { skip, take } = getPageRange({ page: safePage, pageSize });

  const rows = await prisma.product.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: {
      id: true,
      name: true,
      price: true,
      imageUrl: true,
      active: true,
      brand: { select: { name: true } },
    },
  });

  return {
    items: rows.map((row) => ({
      id: row.id,
      name: row.name,
      price: Number(row.price),
      imageUrl: row.imageUrl,
      active: row.active,
      brandName: row.brand.name,
    })),
    total,
    page: safePage,
    pageSize,
    totalPages,
    query,
  };
}

export type AdminProductDetail = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  active: boolean;
  brandId: string;
};

export async function getAdminProductById(
  id: string,
): Promise<AdminProductDetail | null> {
  const row = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      imageUrl: true,
      active: true,
      brandId: true,
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    price: Number(row.price),
    imageUrl: row.imageUrl,
    active: row.active,
    brandId: row.brandId,
  };
}

export async function listBrandsForSelect() {
  return prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export type CreateProductData = {
  name: string;
  description: string;
  price: number;
  brandId: string;
  imageUrl: string;
};

export async function createProduct(data: CreateProductData) {
  return prisma.product.create({
    data: {
      name: data.name,
      description: data.description,
      price: data.price,
      brandId: data.brandId,
      imageUrl: data.imageUrl,
      active: true,
    },
    select: { id: true },
  });
}

export type UpdateProductData = {
  name: string;
  description: string;
  price: number;
  brandId: string;
  imageUrl?: string;
};

export async function updateProduct(id: string, data: UpdateProductData) {
  return prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      price: data.price,
      brandId: data.brandId,
      ...(data.imageUrl ? { imageUrl: data.imageUrl } : {}),
    },
    select: { id: true },
  });
}
