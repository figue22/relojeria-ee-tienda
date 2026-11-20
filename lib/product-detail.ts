export const PRODUCT_WARRANTY_TEXT =
  "Garantía por funcionamiento: cambio por la misma referencia; si elige otro, se ajusta la diferencia; nunca se devuelve el valor completo";

export function isColorAvailable(color: { stock: number }): boolean {
  return color.stock > 0;
}

export function getDefaultSelectedColorId(
  colors: Array<{ id: string; stock: number }>
): string | null {
  const found = colors.find((color) => color.stock > 0);
  return found ? found.id : null;
}

export function isAllOutOfStock(colors: Array<{ stock: number }>): boolean {
  return !colors.some((color) => color.stock > 0);
}

export function resolvePublicProductVisibility(
  product: { active: boolean } | null | undefined
): "available" | "not_found" {
  if (!product || !product.active) return "not_found";
  return "available";
}
