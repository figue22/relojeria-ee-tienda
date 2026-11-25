export type CartStoredItem = {
  colorId: string;
  quantity: number;
};

export type AddCartItemParams = {
  colorId: string;
  quantity: number;
  availableStock: number;
};

export type AddCartItemResult = {
  items: CartStoredItem[];
  addedQuantity: number;
  limited: boolean;
};

export function countCartUnits(items: CartStoredItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function addCartItem(
  items: CartStoredItem[],
  params: AddCartItemParams
): AddCartItemResult {
  const colorId = params.colorId;
  const stock = Math.max(0, Math.floor(params.availableStock));
  const requested = Math.max(0, Math.floor(params.quantity));
  const index = items.findIndex((item) => item.colorId === colorId);

  if (stock <= 0) {
    return {
      items: items.filter((item) => item.colorId !== colorId),
      addedQuantity: 0,
      limited: requested > 0,
    };
  }

  if (index === -1) {
    const nextQuantity = Math.min(requested, stock);
    const addedQuantity = nextQuantity;
    const limited = addedQuantity < requested;
    const nextItems =
      nextQuantity > 0 ? [...items, { colorId, quantity: nextQuantity }] : [...items];
    return { items: nextItems, addedQuantity, limited };
  }

  const current = items[index]!.quantity;
  const maxAdd = Math.max(0, stock - current);
  const addedQuantity = Math.min(requested, maxAdd);
  const nextQuantity = current + addedQuantity;
  const limited = addedQuantity < requested;
  const nextItems = items.map((item, i) =>
    i === index ? { ...item, quantity: nextQuantity } : item
  );
  return { items: nextItems, addedQuantity, limited };
}

export function updateCartItemQuantity(
  items: CartStoredItem[],
  colorId: string,
  quantity: number,
  availableStock: number
): CartStoredItem[] {
  const stock = Math.max(0, Math.floor(availableStock));
  if (stock <= 0) {
    return items.filter((item) => item.colorId !== colorId);
  }
  const clamped = Math.min(Math.max(1, Math.floor(quantity)), stock);
  return items.map((item) =>
    item.colorId === colorId ? { ...item, quantity: clamped } : item
  );
}

export function reconcileCartItems(
  items: CartStoredItem[],
  stockByColorId: Record<string, number>
): CartStoredItem[] {
  return items.flatMap((item) => {
    const rawStock = stockByColorId[item.colorId];
    const stock = Math.max(0, Math.floor(Number.isFinite(rawStock) ? rawStock : 0));
    if (stock <= 0) return [];
    const quantity = Math.min(Math.max(1, Math.floor(item.quantity)), stock);
    return [{ colorId: item.colorId, quantity }];
  });
}

export function removeCartItem(
  items: CartStoredItem[],
  colorId: string
): CartStoredItem[] {
  return items.filter((item) => item.colorId !== colorId);
}

export function calculateLineSubtotal(unitPrice: number, quantity: number): number {
  return unitPrice * quantity;
}

export function calculateCartTotal(
  lines: Array<{ unitPrice: number; quantity: number }>
): number {
  return lines.reduce(
    (sum, line) => sum + calculateLineSubtotal(line.unitPrice, line.quantity),
    0
  );
}
