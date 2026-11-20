import bcrypt from "bcryptjs";

export const GENERIC_LOGIN_ERROR =
  "Credenciales inválidas. Inténtalo de nuevo.";
export const LOGIN_LOCKED_ERROR =
  "Tu cuenta está bloqueada temporalmente por 30 minutos debido a varios intentos fallidos. Intenta más tarde.";
export const SESSION_EXPIRED_MESSAGE =
  "Tu sesión expiró por inactividad. Inicia sesión nuevamente.";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  if (!passwordHash) return false;
  return bcrypt.compare(password, passwordHash);
}
