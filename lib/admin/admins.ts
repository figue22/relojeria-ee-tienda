import { hashPassword } from "../auth/password.ts";

export const ADMIN_EMAIL_MAX_LENGTH = 254;
export const ADMIN_PASSWORD_MIN_LENGTH = 8;
export const ADMIN_EMAIL_DUPLICATE_MESSAGE =
  "Ya existe una cuenta de administrador con ese correo.";

export type AdminAccountInput = {
  email: unknown;
  password: unknown;
  name?: unknown;
};

export type AdminAccountData = {
  email: string;
  password: string;
  name: string | null;
};

export type AdminAccountValidationResult =
  | { ok: true; data: AdminAccountData }
  | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeAdminEmail(input: unknown): string {
  if (typeof input !== "string") return "";
  return input.trim().toLowerCase();
}

export function normalizeAdminName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const name = input.trim().replace(/\s+/g, " ");
  return name.length > 0 ? name : null;
}

export function validateAdminAccount(
  input: unknown,
  existingEmails: readonly string[],
): AdminAccountValidationResult {
  const source =
    input && typeof input === "object" ? (input as Partial<AdminAccountInput>) : {};
  const email = normalizeAdminEmail(source.email);
  if (!email || email.length > ADMIN_EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
    return { ok: false, error: "Escribe un correo electrónico válido." };
  }

  const password = typeof source.password === "string" ? source.password : "";
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `La contraseña debe tener al menos ${ADMIN_PASSWORD_MIN_LENGTH} caracteres.`,
    };
  }

  const duplicate = existingEmails.some(
    (existing) => normalizeAdminEmail(existing) === email,
  );
  if (duplicate) {
    return { ok: false, error: ADMIN_EMAIL_DUPLICATE_MESSAGE };
  }

  return {
    ok: true,
    data: {
      email,
      password,
      name: normalizeAdminName(source.name),
    },
  };
}

export type AdminAccountListItem = {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
};

type AdminAccountCreateResult =
  | { ok: true; account: AdminAccountListItem }
  | { ok: false; error: string };

type AdminRow = {
  id?: unknown;
  email?: unknown;
  name?: unknown;
  passwordHash?: unknown;
  failedLoginAttempts?: unknown;
  lockoutUntil?: unknown;
  createdAt?: unknown;
};

type AdminDb = {
  admin: {
    findMany: (...args: never[]) => Promise<unknown>;
    create: (...args: never[]) => Promise<unknown>;
  };
  $transaction: <T>(fn: (tx: AdminDb) => Promise<T>) => Promise<T>;
};

function asAdminRows(value: unknown): AdminRow[] {
  if (!Array.isArray(value)) return [];
  return value.filter((row) => !!row && typeof row === "object") as AdminRow[];
}

function asAdminRow(value: unknown): AdminRow | null {
  if (!value || typeof value !== "object") return null;
  return value as AdminRow;
}

function toIsoDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return typeof value === "string" ? value : "";
}

function isUniqueViolation(error: unknown): boolean {
  return (
    !!error &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function getAllAdminEmails(db: AdminDb): Promise<string[]> {
  const rows = asAdminRows(
    await db.admin.findMany({ select: { email: true } } as never),
  );
  return rows
    .map((row) => normalizeAdminEmail(row.email))
    .filter((email) => email.length > 0);
}

export async function listAdminAccounts(db: unknown): Promise<AdminAccountListItem[]> {
  const rows = asAdminRows(
    await (db as AdminDb).admin.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, name: true, createdAt: true },
    } as never),
  );
  return rows.map((row) => ({
    id: typeof row.id === "string" ? row.id : "",
    email: normalizeAdminEmail(row.email),
    name: typeof row.name === "string" && row.name.length > 0 ? row.name : null,
    createdAt: toIsoDate(row.createdAt),
  }));
}

export async function createAdminAccount(
  db: unknown,
  input: unknown,
): Promise<AdminAccountCreateResult> {
  const client = db as AdminDb;
  const existing = await getAllAdminEmails(client);
  const validated = validateAdminAccount(input, existing);
  if (!validated.ok) return validated;

  const passwordHash = await hashPassword(validated.data.password);

  try {
    return await client.$transaction(async (tx) => {
      const current = await getAllAdminEmails(tx);
      const recheck = validateAdminAccount(input, current);
      if (!recheck.ok) return recheck;

      const created = asAdminRow(
        await tx.admin.create({
          data: {
            email: recheck.data.email,
            name: recheck.data.name,
            passwordHash,
            failedLoginAttempts: 0,
            lockoutUntil: null,
          },
          select: { id: true, email: true, name: true, createdAt: true },
        } as never),
      );
      if (!created) return { ok: false as const, error: "No se pudo crear la cuenta." };

      return {
        ok: true as const,
        account: {
          id: typeof created.id === "string" ? created.id : "",
          email: normalizeAdminEmail(created.email),
          name:
            typeof created.name === "string" && created.name.length > 0
              ? created.name
              : null,
          createdAt: toIsoDate(created.createdAt),
        },
      };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: ADMIN_EMAIL_DUPLICATE_MESSAGE };
    }
    throw error;
  }
}
