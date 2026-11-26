"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import {
  createAdminAccountAction,
  type AdminAccountActionState,
} from "../actions";
import type { AdminAccountListItem } from "@/lib/admin/admins";
import { formatAdminCreatedAt } from "@/lib/format";

const initialState: AdminAccountActionState = { ok: false };
const MESSAGE_TIMEOUT_MS = 4000;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="admin-button admin-link-button" disabled={pending}>
      {pending ? "Creando..." : "Crear cuenta"}
    </button>
  );
}

function CreateAdminAccountForm() {
  const [state, formAction] = useFormState(createAdminAccountAction, initialState);
  const [visibleState, setVisibleState] = useState<AdminAccountActionState>(initialState);

  useEffect(() => {
    setVisibleState(state);
    if (!state.message && !state.fieldError) return;
    const timeout = setTimeout(() => setVisibleState(initialState), MESSAGE_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [state]);

  return (
    <form action={formAction} className="admin-form" style={{ maxWidth: 520 }}>
      <label className="admin-field">
        <span>Correo electrónico</span>
        <input name="email" type="email" className="admin-input" maxLength={254} required />
      </label>
      <label className="admin-field">
        <span>Nombre (opcional)</span>
        <input name="name" className="admin-input" maxLength={80} />
      </label>
      <label className="admin-field">
        <span>Contraseña</span>
        <input name="password" type="password" className="admin-input" minLength={8} autoComplete="new-password" required />
      </label>
      {visibleState.fieldError ? <p className="admin-error" role="alert">{visibleState.fieldError}</p> : null}
      {visibleState.ok && visibleState.message ? <p className="admin-success" role="status">{visibleState.message}</p> : null}
      <div><SubmitButton /></div>
    </form>
  );
}

export function AdminAccountsManager({ accounts }: { accounts: AdminAccountListItem[] }) {
  return (
    <div className="admin-form">
      <CreateAdminAccountForm />
      {accounts.length === 0 ? (
        <p className="admin-muted">No hay cuentas registradas.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table" style={{ minWidth: 520 }}>
            <thead><tr><th>Correo</th><th>Nombre</th><th>Creada</th></tr></thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td>{account.email}</td>
                  <td>{account.name ?? "—"}</td>
                  <td>{formatAdminCreatedAt(account.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
