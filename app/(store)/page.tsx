import { getActiveProductsPage } from "@/lib/products";
import { CatalogLoadMore } from "@/components/catalog/CatalogLoadMore";
import { EmptyCatalog } from "@/components/catalog/EmptyCatalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const page = await getActiveProductsPage({ skip: 0 });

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

      {page.items.length === 0 ? (
        <EmptyCatalog />
      ) : (
        <div className="catalog-content">
          <CatalogLoadMore
            initialProducts={page.items}
            initialHasMore={page.hasMore}
            initialNextSkip={page.nextSkip}
          />
        </div>
      )}
    </section>
  );
}
