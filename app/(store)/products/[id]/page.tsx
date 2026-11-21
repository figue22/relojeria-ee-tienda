import { notFound } from "next/navigation";
import { getActiveProductDetailById } from "@/lib/products";
import { ProductDetail } from "@/components/product/ProductDetail";

export const dynamic = "force-dynamic";

type Props = {
  params: { id: string };
};

export default async function ProductDetailPage({ params }: Props) {
  const product = await getActiveProductDetailById(params.id);

  if (!product) {
    notFound();
  }

  return (
    <section className="product-detail-page">
      <ProductDetail product={product} />
    </section>
  );
}
