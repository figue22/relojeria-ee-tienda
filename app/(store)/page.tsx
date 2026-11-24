import Image from "next/image";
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
      <div className="catalog-hero-media" aria-hidden="true">
        <Image
          src="/images/QuienesSomos.jpeg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="catalog-hero-image"
        />
        <div className="catalog-hero-overlay">
          <div className="catalog-intro">
            <p className="catalog-eyebrow">Relojería EE</p>
            <h1 className="catalog-title">Encuentra tu reloj</h1>
            <p className="catalog-subtitle">
              Cerca de 170 referencias de 16 marcas, con asesoría y confianza
              en cada compra.
            </p>
          </div>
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
