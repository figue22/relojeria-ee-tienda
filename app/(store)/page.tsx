import { getActiveProductsPage, getCatalogFilterOptions } from "@/lib/products";
import { CatalogBrowser } from "@/components/catalog/CatalogBrowser";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [page, filterOptions] = await Promise.all([
    getActiveProductsPage({ skip: 0 }),
    getCatalogFilterOptions(),
  ]);

  return (
    <section className="catalog-page">
      <div className="catalog-intro">
        <div className="catalog-intro-text">
          <h1 className="catalog-title">Encuentra tu reloj</h1>
          <p className="catalog-subtitle">
            Cerca de 170 referencias de 16 marcas
          </p>
        </div>
      </div>

      <div className="catalog-content">
        <CatalogBrowser
          initialProducts={page.items}
          initialHasMore={page.hasMore}
          initialNextSkip={page.nextSkip}
          filterOptions={filterOptions}
        />
      </div>
    </section>
  );
}
