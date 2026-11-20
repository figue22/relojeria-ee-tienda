export type ColorEntryInput = {
  id?: unknown;
  name?: unknown;
  stock?: unknown;
};

export type ValidColorEntry = {
  id?: string;
  name: string;
  stock: number;
};

export type ColorEntryErrors = {
  name?: string;
  stock?: string;
};

export type ColorValidationErrors = {
  form?: string;
  items?: Array<ColorEntryErrors | undefined>;
};

export type ColorValidationResult =
  | { ok: true; data: ValidColorEntry[] }
  | { ok: false; errors: ColorValidationErrors };

export function normalizeColorName(name: string): string {
  return name.trim();
}

function parseStock(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return null;
    if (!/^-?\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isInteger(n) ? n : null;
  }
  return null;
}

export function validateColorEntries(
  colors: ColorEntryInput[] | null | undefined,
  options: { requireAtLeastOne?: boolean } = {},
): ColorValidationResult {
  const requireAtLeastOne = options.requireAtLeastOne === true;
  const list = Array.isArray(colors) ? colors : [];
  const errors: ColorValidationErrors = {};
  const items: Array<ColorEntryErrors | undefined> = [];
  const data: ValidColorEntry[] = [];
  const seenNames = new Map<string, number[]>();

  if (requireAtLeastOne && list.length === 0) {
    errors.form = "Debes agregar al menos un color.";
  }

  list.forEach((entry, index) => {
    const itemErrors: ColorEntryErrors = {};
    const rawName = typeof entry?.name === "string" ? entry.name : "";
    const name = normalizeColorName(rawName);
    const stock = parseStock(entry?.stock);
    const rawId = typeof entry?.id === "string" ? entry.id.trim() : "";

    if (!name) {
      itemErrors.name = "El nombre del color es obligatorio.";
    } else {
      const key = name.toLocaleLowerCase("es");
      const indexes = seenNames.get(key) ?? [];
      indexes.push(index);
      seenNames.set(key, indexes);
    }

    if (stock === null || stock < 0) {
      itemErrors.stock = "El stock debe ser un número entero mayor o igual a 0.";
    }

    if (itemErrors.name || itemErrors.stock) {
      items[index] = itemErrors;
    }

    data[index] = {
      ...(rawId ? { id: rawId } : {}),
      name,
      stock: stock ?? 0,
    };
  });

  seenNames.forEach((indexes) => {
    if (indexes.length > 1) {
      for (const index of indexes) {
        const current = items[index] ?? {};
        current.name = "El nombre del color está repetido en este producto.";
        items[index] = current;
      }
    }
  });

  const hasItemErrors = items.some((item) => item && (item.name || item.stock));
  if (errors.form || hasItemErrors) {
    if (hasItemErrors) errors.items = items;
    return { ok: false, errors };
  }

  return { ok: true, data };
}

export function computeTotalStock(colors: Array<{ stock: number }>): number {
  return colors.reduce((sum, color) => sum + (Number.isFinite(color.stock) ? color.stock : 0), 0);
}
