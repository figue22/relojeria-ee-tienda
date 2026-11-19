export function normalizePagination({
  skip = 0,
  take,
  pageSize = 12,
}: {
  skip?: number;
  take?: number;
  pageSize?: number;
} = {}): { skip: number; take: number } {
  const normalizedSkip = Math.max(0, Math.floor(Number.isFinite(skip) ? skip : 0));
  const rawTake =
    typeof take === "number" && Number.isFinite(take) && take > 0 ? take : pageSize;
  const normalizedTake = Math.max(1, Math.floor(rawTake));
  return { skip: normalizedSkip, take: normalizedTake };
}

export function getPageRange({
  page = 1,
  pageSize = 12,
}: {
  page?: number;
  pageSize?: number;
} = {}): { skip: number; take: number } {
  const safePage =
    typeof page === "number" && Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
  const take = Math.max(1, Math.floor(pageSize));
  return { skip: (safePage - 1) * take, take };
}

export function mergeUniqueById<T extends { id: string }>(
  existing: T[],
  incoming: T[]
): T[] {
  const seen = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}
