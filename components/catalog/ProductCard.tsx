import Image from "next/image";
import Link from "next/link";
import { formatCOP } from "@/lib/format";
import type { CatalogProduct } from "@/lib/products";

type Props = {
  product: CatalogProduct;
};

export function ProductCard({ product }: Props) {
  return (
    <Link href={`/products/${product.id}`} className="product-card-link">
      <article className="product-card">
        <div className="product-image-wrap">
          <Image
            src={product.imageUrl}
            alt={product.name}
            width={600}
            height={600}
            className="product-image"
            sizes="(max-width: 767px) 45vw, 280px"
          />
        </div>
        <div className="product-info">
          <p className="product-brand">{product.brandName}</p>
          <h3 className="product-name">{product.name}</h3>
          <p className="product-price">{formatCOP(product.price)}</p>
          <p
            className={`product-status-agotado${product.isOutOfStock ? "" : " is-hidden"}`}
            aria-hidden={product.isOutOfStock ? undefined : true}
          >
            Agotado
          </p>
        </div>
      </article>
    </Link>
  );
}
