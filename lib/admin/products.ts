import { prisma } from "../db.ts";
import { getPageRange } from "../catalog.ts";

export const ADMIN_PRODUCTS_PAGE_SIZE = 10;

export type AdminProductColor = {
  id: string;
  name: string;
  stock: number;
};

export type AdminProductListItem = {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  active: boolean;
  brandName: string;
  stockTotal: number;
  colors: AdminProductColor[];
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
      colors: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, name: true, stock: true },
      },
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
      stockTotal: row.colors.reduce((sum, c) => sum + c.stock, 0),
      colors: row.colors,
    })),
    total,
    page: safePage,
    pageSize,
    totalPages,
    query,
  };
}

export type AdminProductColorDetail = {
  id: string;
  name: string;
  stock: number;
  hasOrders: boolean;
};

export type AdminProductDetail = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  active: boolean;
  brandId: string;
  colors: AdminProductColorDetail[];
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
      colors: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          name: true,
          stock: true,
          _count: { select: { orderItems: true } },
        },
      },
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
    colors: row.colors.map((c) => ({
      id: c.id,
      name: c.name,
      stock: c.stock,
      hasOrders: c._count.orderItems > 0,
    })),
  };
}

export async function listBrandsForSelect() {
  return prisma.brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export type ColorInputData = {
  id?: string;
  name: string;
  stock: number;
};

export type ProductWithColorsData = {
  name: string;
  description: string;
  price: number;
  brandId: string;
  imageUrl?: string;
  active: boolean;
  colors: ColorInputData[];
};

export class ColorInOrdersError extends Error {
  constructor() {
    super(
      "Este color ya tiene pedidos asociados y no se puede quitar. Solo puedes dejar su stock en 0.",
    );
    this.name = "ColorInOrdersError";
  }
}

export async function createProduct(data: {
  name: string;
  description: string;
  price: number;
  brandId: string;
  imageUrl: string;
  active: boolean;
  colors: ColorInputData[];
}) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        brandId: data.brandId,
        imageUrl: data.imageUrl,
        active: data.active,
        colors: {
          create: data.colors.map((c) => ({ name: c.name, stock: c.stock })),
        },
      },
      select: { id: true },
    });
    return product;
  });
}

export async function updateProductWithColors(
  id: string,
  data: ProductWithColorsData,
): Promise<{ id: string }> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id },
      select: {
        id: true,
        imageUrl: true,
        colors: {
          select: {
            id: true,
            _count: { select: { orderItems: true } },
          },
        },
      },
    });
    if (!existing) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    const incomingIds = new Set(
      data.colors.filter((c) => c.id).map((c) => c.id as string),
    );
    for (const color of existing.colors) {
      if (!incomingIds.has(color.id) && color._count.orderItems > 0) {
        throw new ColorInOrdersError();
      }
    }

    await tx.product.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        brandId: data.brandId,
        active: data.active,
        ...(data.imageUrl ? { imageUrl: data.imageUrl } : {}),
      },
    });

    const existingIds = new Set(existing.colors.map((c) => c.id));
    for (const incoming of data.colors) {
      if (incoming.id && existingIds.has(incoming.id)) {
        await tx.color.update({
          where: { id: incoming.id },
          data: { name: incoming.name, stock: incoming.stock },
        });
      } else {
        await tx.color.create({
          data: {
            productId: id,
            name: incoming.name,
            stock: incoming.stock,
          },
        });
      }
    }

    const toDelete = existing.colors.filter((c) => !incomingIds.has(c.id));
    if (toDelete.length > 0) {
      await tx.color.deleteMany({
        where: { id: { in: toDelete.map((c) => c.id) } },
      });
    }

    return { id };
  });
}

export async function setProductActive(
  id: string,
  active: boolean,
): Promise<{ id: string } | null> {
  if (active) {
    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true, _count: { select: { colors: true } } },
    });
    if (!product) return null;
    if (product._count.colors < 1) {
      throw new Error("ACTIVE_REQUIRES_COLOR");
    }
  }
  const updated = await prisma.product.update({
    where: { id },
    data: { active },
    select: { id: true },
  });
  return updated;
}

export async function updateProductColorStock(
  colorId: string,
  stock: number,
): Promise<boolean> {
  if (!Number.isInteger(stock) || stock < 0) {
    throw new Error("INVALID_STOCK");
  }
  const result = await prisma.color.updateMany({
    where: { id: colorId },
    data: { stock },
  });
  return result.count === 1;
}
