"use client";

import { useFormState, useFormStatus } from "react-dom";
import { authenticate } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="admin-button" disabled={pending}>
      {pending ? "Ingresando..." : "Ingresar"}
    </button>
  );
}

export function LoginForm({
  callbackUrl,
  infoMessage,
}: {
  callbackUrl: string;
  infoMessage?: string;
}) {
  const [errorMessage, formAction] = useFormState(authenticate, undefined);

  return (
    <form action={formAction} className="admin-form">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <label className="admin-field">
        <span>Correo</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="admin-input"
        />
      </label>
      <label className="admin-field">
        <span>Contraseña</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="admin-input"
        />
      </label>
      {infoMessage ? (
        <p className="admin-info" role="status">
          {infoMessage}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="admin-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      <SubmitButton />
    </form>
  );
}
