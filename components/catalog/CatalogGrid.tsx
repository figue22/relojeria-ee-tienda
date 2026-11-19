import type { CatalogProduct } from "@/lib/products";
import { ProductCard } from "./ProductCard";

type Props = {
  products: CatalogProduct[];
};

export function CatalogGrid({ products }: Props) {
  return (
    <div className="catalog-grid" aria-label="Productos">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
