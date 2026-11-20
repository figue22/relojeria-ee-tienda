import Image from "next/image";
import { formatCOP } from "@/lib/format";
import { PRODUCT_WARRANTY_TEXT, isAllOutOfStock } from "@/lib/product-detail";
import type { ProductDetail as ProductDetailType } from "@/lib/products";
import { ColorSelector } from "./ColorSelector";

type Props = {
  product: ProductDetailType;
};

export function ProductDetail({ product }: Props) {
  const allOut = isAllOutOfStock(product.colors);

  return (
    <div className="product-detail">
      <div className="product-detail-image-wrap">
        <Image
          src={product.imageUrl}
          alt={product.name}
          width={800}
          height={800}
          className="product-detail-image"
          sizes="(max-width: 767px) 100vw, 480px"
          priority
        />
      </div>
      <div className="product-detail-info">
        <p className="product-detail-brand">{product.brandName}</p>
        <h1 className="product-detail-name">{product.name}</h1>
        <p className="product-detail-price">{formatCOP(product.price)}</p>
        {product.description ? (
          <p className="product-detail-description">{product.description}</p>
        ) : null}
        <section className="product-detail-warranty">
          <h2 className="product-detail-section-title">Garantía</h2>
          <p>{PRODUCT_WARRANTY_TEXT}</p>
        </section>
        <ColorSelector colors={product.colors} />
        {allOut ? <p className="product-status-agotado">Agotado</p> : null}
        <button type="button" className="add-to-cart-button" disabled>
          Agregar al carrito
        </button>
      </div>
    </div>
  );
}
