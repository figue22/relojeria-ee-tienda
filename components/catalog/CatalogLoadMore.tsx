"use client";

import { useState, useTransition } from "react";
import { loadMoreProducts } from "@/app/actions/catalog";
import { mergeUniqueById } from "@/lib/catalog";
import type { CatalogProduct } from "@/lib/products";
import { CatalogGrid } from "./CatalogGrid";

type Props = {
  initialProducts: CatalogProduct[];
  initialHasMore: boolean;
  initialNextSkip: number;
};

export function CatalogLoadMore({
  initialProducts,
  initialHasMore,
  initialNextSkip,
}: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextSkip, setNextSkip] = useState(initialNextSkip);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onLoadMore() {
    setError(null);
    startTransition(async () => {
      try {
        const page = await loadMoreProducts({ skip: nextSkip });
        setProducts((prev) => mergeUniqueById(prev, page.items));
        setHasMore(page.hasMore);
        setNextSkip(page.nextSkip);
      } catch {
        setError("No se pudieron cargar más productos. Intenta de nuevo.");
      }
    });
  }

  return (
    <>
      <CatalogGrid products={products} />
      <div className="catalog-footer">
        <p className="catalog-count">
          Mostrando {products.length} producto{products.length === 1 ? "" : "s"}
        </p>
        {error ? <p className="catalog-error">{error}</p> : null}
        {hasMore ? (
          <button
            type="button"
            className="load-more-button"
            onClick={onLoadMore}
            disabled={isPending}
          >
            {isPending ? "Cargando..." : "Ver más relojes"}
          </button>
        ) : null}
      </div>
    </>
  );
}
