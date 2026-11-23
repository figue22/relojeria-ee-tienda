"use client";

import { useState, useTransition } from "react";
import { loadMoreProducts } from "@/app/actions/catalog";
import { hasCatalogFilters, mergeUniqueById, normalizeCatalogFilters } from "@/lib/catalog";
import type { CatalogFilters } from "@/lib/catalog";
import type { CatalogFilterOptions, CatalogProduct } from "@/lib/products";
import { CatalogGrid } from "./CatalogGrid";
import { EmptyCatalog } from "./EmptyCatalog";

type Props = {
  initialProducts: CatalogProduct[];
  initialHasMore: boolean;
  initialNextSkip: number;
  filterOptions: CatalogFilterOptions;
};

export function CatalogBrowser({
  initialProducts,
  initialHasMore,
  initialNextSkip,
  filterOptions,
}: Props) {
  const [filters, setFilters] = useState<CatalogFilters>({
    q: "",
    brandId: "",
    color: "",
  });
  const [draftQuery, setDraftQuery] = useState("");
  const [products, setProducts] = useState(initialProducts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextSkip, setNextSkip] = useState(initialNextSkip);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function applyFilters(nextInput: Partial<CatalogFilters>) {
    const nextFilters = normalizeCatalogFilters({ ...filters, ...nextInput });
    setError(null);
    startTransition(async () => {
      try {
        const page = await loadMoreProducts({ skip: 0, filters: nextFilters });
        setFilters(nextFilters);
        setProducts(page.items);
        setHasMore(page.hasMore);
        setNextSkip(page.nextSkip);
      } catch {
        setError("No se pudieron cargar los productos. Intenta de nuevo.");
      }
    });
  }

  function onSubmitSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    applyFilters({ q: draftQuery });
  }

  function onClear() {
    setDraftQuery("");
    applyFilters({ q: "", brandId: "", color: "" });
  }

  function onLoadMore() {
    setError(null);
    startTransition(async () => {
      try {
        const page = await loadMoreProducts({ skip: nextSkip, filters });
        setProducts((prev) => mergeUniqueById(prev, page.items));
        setHasMore(page.hasMore);
        setNextSkip(page.nextSkip);
      } catch {
        setError("No se pudieron cargar más productos. Intenta de nuevo.");
      }
    });
  }

  const active = hasCatalogFilters(filters);

  return (
    <>
      <form className="catalog-filters" onSubmit={onSubmitSearch} role="search">
        <div className="catalog-filter-field catalog-filter-search">
          <label htmlFor="catalog-search" className="catalog-filter-label">
            Buscar
          </label>
          <div className="catalog-search-row">
            <input
              id="catalog-search"
              type="search"
              className="form-input"
              value={draftQuery}
              onChange={(e) => setDraftQuery(e.target.value)}
              placeholder="Nombre o marca"
              disabled={isPending}
            />
            <button type="submit" className="load-more-button catalog-filter-btn" disabled={isPending}>
              Buscar
            </button>
          </div>
        </div>

        <div className="catalog-filter-field">
          <label htmlFor="catalog-brand" className="catalog-filter-label">
            Marca
          </label>
          <select
            id="catalog-brand"
            className="form-input"
            value={filters.brandId}
            onChange={(e) => applyFilters({ brandId: e.target.value })}
            disabled={isPending}
          >
            <option value="">Todas las marcas</option>
            {filterOptions.brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </div>

        <div className="catalog-filter-field">
          <label htmlFor="catalog-color" className="catalog-filter-label">
            Color
          </label>
          <select
            id="catalog-color"
            className="form-input"
            value={filters.color}
            onChange={(e) => applyFilters({ color: e.target.value })}
            disabled={isPending}
          >
            <option value="">Todos los colores</option>
            {filterOptions.colors.map((color) => (
              <option key={color} value={color}>
                {color}
              </option>
            ))}
          </select>
        </div>

        {active ? (
          <div className="catalog-filter-actions">
            <button
              type="button"
              className="cart-remove-btn catalog-clear-btn"
              onClick={onClear}
              disabled={isPending}
            >
              Limpiar
            </button>
          </div>
        ) : null}
      </form>

      {products.length === 0 ? (
        active ? (
          <div className="catalog-empty" role="status">
            <p>No se encontraron productos con los criterios seleccionados.</p>
            <p className="admin-muted">Prueba ajustando o limpiando la búsqueda y filtros.</p>
          </div>
        ) : (
          <EmptyCatalog />
        )
      ) : (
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
      )}

      {products.length === 0 && error ? <p className="catalog-error">{error}</p> : null}
    </>
  );
}