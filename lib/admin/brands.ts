import "node:fs";

export const BRAND_NAME_MIN = 1;
export const BRAND_NAME_MAX = 40;
export const BRAND_DELETE_BLOCKED_MESSAGE =
  "Mueve sus productos a otra marca antes de eliminarla";

export type BrandRecord = { id: string; name: string };
export type BrandValidationResult =
  | { ok: true; data: { name: string; key: string } }
  | { ok: false; error: string };

export function normalizeBrandName(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.trim().replace(/\s+/g, " ");
}

export function brandNameKey(input: string): string {
  return normalizeBrandName(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-CO");
}

export function validateBrandName(
  input: unknown,
  existing: BrandRecord[],
  currentId?: string,
): BrandValidationResult {
  const name = normalizeBrandName(input);
  if (name.length < BRAND_NAME_MIN) {
    return { ok: false, error: "El nombre de la marca es obligatorio." };
  }
  if (name.length > BRAND_NAME_MAX) {
    return {
      ok: false,
      error: `El nombre de la marca debe tener máximo ${BRAND_NAME_MAX} caracteres.`,
    };
  }

  const key = brandNameKey(name);
  const duplicate = existing.some(
    (brand) => brand.id !== currentId && brandNameKey(brand.name) === key,
  );
  if (duplicate) {
    return { ok: false, error: "Ya existe una marca con ese nombre." };
  }

  return { ok: true, data: { name, key } };
}

export function canDeleteBrand(productCount: number): boolean {
  return productCount === 0;
}

export type AdminBrandListItem = {
  id: string;
  name: string;
  productCount: number;
};

type BrandDb = {
  brand: {
    findMany: (...args: never[]) => Promise<unknown>;
    findUnique: (...args: never[]) => Promise<unknown>;
    create: (...args: never[]) => Promise<unknown>;
    update: (...args: never[]) => Promise<unknown>;
    delete: (...args: never[]) => Promise<unknown>;
  };
  $transaction: <T>(fn: (tx: BrandDb) => Promise<T>) => Promise<T>;
};

function asBrandRows(value: unknown): Array<{ id: string; name: string; _count?: { products: number } }> {
  if (!Array.isArray(value)) return [];
  return value as Array<{ id: string; name: string; _count?: { products: number } }>;
}

function asBrand(value: unknown): { id: string; name: string; _count?: { products: number } } | null {
  if (!value || typeof value !== "object") return null;
  return value as { id: string; name: string; _count?: { products: number } };
}

export async function listAdminBrands(db: unknown): Promise<AdminBrandListItem[]> {
  const rows = asBrandRows(await (db as BrandDb).brand.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { products: true } } },
  } as never));
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    productCount: row._count?.products ?? 0,
  }));
}

async function getAllBrandNames(db: unknown): Promise<BrandRecord[]> {
  const rows = asBrandRows(await (db as BrandDb).brand.findMany({ select: { id: true, name: true } } as never));
  return rows.map((r) => ({ id: r.id, name: r.name }));
}

export async function createAdminBrand(
  db: unknown,
  input: unknown,
): Promise<{ ok: true; brand: { id: string; name: string } } | { ok: false; error: string }> {
  const client = db as BrandDb;
  const existing = await getAllBrandNames(client);
  const validated = validateBrandName(input, existing);
  if (!validated.ok) return validated;

  return client.$transaction(async (tx) => {
    const current = await getAllBrandNames(tx);
    const recheck = validateBrandName(validated.data.name, current);
    if (!recheck.ok) return recheck;
    const brand = asBrand(await tx.brand.create({
      data: { name: recheck.data.name },
      select: { id: true, name: true },
    } as never));
    if (!brand) return { ok: false as const, error: "No se pudo crear la marca." };
    return { ok: true as const, brand: { id: brand.id, name: brand.name } };
  });
}

export async function renameAdminBrand(
  db: unknown,
  params: { id: string; name: unknown },
): Promise<{ ok: true; brand: { id: string; name: string } } | { ok: false; error: string }> {
  const client = db as BrandDb;
  const existing = await getAllBrandNames(client);
  if (!existing.some((b) => b.id === params.id)) return { ok: false, error: "La marca no existe." };
  const validated = validateBrandName(params.name, existing, params.id);
  if (!validated.ok) return validated;

  return client.$transaction(async (tx) => {
    const current = await getAllBrandNames(tx);
    if (!current.some((b) => b.id === params.id)) return { ok: false as const, error: "La marca no existe." };
    const recheck = validateBrandName(validated.data.name, current, params.id);
    if (!recheck.ok) return recheck;
    const brand = asBrand(await tx.brand.update({
      where: { id: params.id },
      data: { name: recheck.data.name },
      select: { id: true, name: true },
    } as never));
    if (!brand) return { ok: false as const, error: "No se pudo actualizar la marca." };
    return { ok: true as const, brand: { id: brand.id, name: brand.name } };
  });
}

export async function deleteAdminBrand(
  db: unknown,
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const client = db as BrandDb;
  return client.$transaction(async (tx) => {
    const brand = asBrand(await tx.brand.findUnique({
      where: { id },
      select: { id: true, _count: { select: { products: true } } },
    } as never));
    if (!brand) return { ok: false as const, error: "La marca no existe." };
    if (!canDeleteBrand(brand._count?.products ?? 0)) {
      return { ok: false as const, error: BRAND_DELETE_BLOCKED_MESSAGE };
    }
    await tx.brand.delete({ where: { id } } as never);
    return { ok: true as const };
  });
}
