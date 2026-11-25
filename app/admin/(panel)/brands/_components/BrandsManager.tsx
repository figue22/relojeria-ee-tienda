"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { createBrandAction, renameBrandAction, deleteBrandAction, type BrandActionState } from "../actions";

type Brand = { id: string; name: string; productCount: number };
const initialState: BrandActionState = { ok: false };
const MESSAGE_TIMEOUT_MS = 4000;

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className="admin-button admin-link-button" disabled={pending}>{pending ? pendingLabel : label}</button>;
}

function CreateBrandForm() {
  const [state, formAction] = useFormState(createBrandAction, initialState);
  const [visibleState, setVisibleState] = useState<BrandActionState>(initialState);

  useEffect(() => {
    setVisibleState(state);
    if (!state.message && !state.fieldError) return;
    const timeout = setTimeout(() => setVisibleState(initialState), MESSAGE_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [state]);

  return (
    <form action={formAction} className="admin-form" style={{ maxWidth: 520 }}>
      <label className="admin-field">
        <span>Nueva marca</span>
        <input name="name" className="admin-input" maxLength={40} required />
      </label>
      {visibleState.fieldError ? <p className="admin-error" role="alert">{visibleState.fieldError}</p> : null}
      {visibleState.ok && visibleState.message ? <p className="admin-success" role="status">{visibleState.message}</p> : null}
      <div><SubmitButton label="Crear marca" pendingLabel="Creando..." /></div>
    </form>
  );
}

function BrandRow({ brand }: { brand: Brand }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteState, setDeleteState] = useState<BrandActionState>({ ok: false });
  const [state, formAction] = useFormState(renameBrandAction.bind(null, brand.id), initialState);

  useEffect(() => { if (state.ok) setEditing(false); }, [state.ok]);

  useEffect(() => {
    if (!deleteState.message && !deleteState.fieldError) return;
    const timeout = setTimeout(() => setDeleteState({ ok: false }), MESSAGE_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [deleteState]);

  async function onDelete() {
    const result = await deleteBrandAction(brand.id);
    setDeleteState(result);
    if (result.ok) setConfirmDelete(false);
  }

  return (
    <tr>
      <td>
        {editing ? (
          <form action={formAction} className="admin-row-actions" style={{ alignItems: "flex-start" }}>
            <label className="admin-field" style={{ margin: 0, minWidth: 220 }}>
              <span className="sr-only" style={{ position: "absolute", left: -9999 }}>Nombre de marca</span>
              <input name="name" className="admin-input" defaultValue={brand.name} maxLength={40} required />
              {state.fieldError ? <span className="admin-error">{state.fieldError}</span> : null}
            </label>
            <SubmitButton label="Guardar" pendingLabel="Guardando..." />
            <button type="button" className="admin-button admin-button-secondary" onClick={() => setEditing(false)}>Cancelar</button>
          </form>
        ) : (
          brand.name
        )}
      </td>
      <td>{brand.productCount}</td>
      <td>
        <div className="admin-row-actions">
          {!editing ? <button type="button" className="admin-inline-link" onClick={() => setEditing(true)}>Renombrar</button> : null}
          <button type="button" className="admin-button admin-button-danger" onClick={() => { setConfirmDelete(true); setDeleteState({ ok: false }); }}>Eliminar</button>
        </div>
        {deleteState.message && !deleteState.ok ? <p className="admin-error" role="alert">{deleteState.message}</p> : null}
        {confirmDelete ? (
          <dialog open className="admin-dialog" style={{ position: "static", marginTop: 8 }}>
            <div className="admin-dialog-content">
              <p className="admin-dialog-title">¿Eliminar marca?</p>
              <p className="admin-muted">Se eliminará “{brand.name}”. Esta acción no se puede deshacer.</p>
              <div className="admin-dialog-actions">
                <button type="button" className="admin-button admin-button-secondary" onClick={() => setConfirmDelete(false)}>Cancelar</button>
                <button type="button" className="admin-button admin-button-danger" onClick={onDelete}>Confirmar eliminación</button>
              </div>
            </div>
          </dialog>
        ) : null}
      </td>
    </tr>
  );
}

export function BrandsManager({ brands }: { brands: Brand[] }) {
  return (
    <div className="admin-form">
      <CreateBrandForm />
      {brands.length === 0 ? (
        <p className="admin-muted">No hay marcas registradas.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table" style={{ minWidth: 520 }}>
            <thead><tr><th>Marca</th><th>Productos</th><th>Acciones</th></tr></thead>
            <tbody>
              {brands.map((brand) => <BrandRow key={brand.id} brand={brand} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
