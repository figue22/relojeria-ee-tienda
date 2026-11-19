export function EmptyCatalog() {
  return (
    <div className="catalog-empty" role="status">
      <p className="catalog-empty-title">No hay productos disponibles</p>
      <p className="catalog-empty-text">
        En este momento no hay productos activos en el catálogo.
      </p>
    </div>
  );
}
