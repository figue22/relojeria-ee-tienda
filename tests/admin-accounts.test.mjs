import test from "node:test";
import assert from "node:assert/strict";
import {
  createAdminAccount,
  listAdminAccounts,
  normalizeAdminEmail,
  normalizeAdminName,
  validateAdminAccount,
} from "../lib/admin/admins.ts";
import { verifyPassword } from "../lib/auth/password.ts";

test("normalizeAdminEmail trims and lowercases", () => {
  assert.equal(normalizeAdminEmail("  Moraema297@Gmail.com  "), "moraema297@gmail.com");
  assert.equal(normalizeAdminEmail(undefined), "");
  assert.equal(normalizeAdminEmail(123), "");
});

test("normalizeAdminName returns trimmed name or null", () => {
  assert.equal(normalizeAdminName("  Mora  "), "Mora");
  assert.equal(normalizeAdminName("   "), null);
  assert.equal(normalizeAdminName(null), null);
});

test("validateAdminAccount accepts valid data and trims name", () => {
  const result = validateAdminAccount(
    { email: "  Moraema297@Gmail.com ", password: "Segura123", name: "  Mora  " },
    [],
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.email, "moraema297@gmail.com");
  assert.equal(result.data.name, "Mora");
  assert.equal(result.data.password, "Segura123");
});

test("validateAdminAccount rejects invalid email", () => {
  const result = validateAdminAccount(
    { email: "correo-invalido", password: "Segura123" },
    [],
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /correo/i);
});

test("validateAdminAccount rejects password shorter than eight characters", () => {
  const result = validateAdminAccount(
    { email: "moraema297@gmail.com", password: "cort12" },
    [],
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /contrase/i);
});

test("validateAdminAccount rejects duplicate email ignoring case", () => {
  const result = validateAdminAccount(
    { email: "MORAEMA297@gmail.com", password: "Segura123" },
    ["otro@gmail.com", "moraema297@gmail.com"],
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /ya existe/i);
});

function createFakeAdminDb(initialRows = []) {
  const state = { rows: [...initialRows], created: [] };
  const db = {
    admin: {
      findMany: async () => state.rows.map((row) => ({ ...row })),
      create: async ({ data, select }) => {
        const row = {
          ...data,
          id: `admin-${state.created.length + 1}`,
          createdAt: new Date("2026-01-01T00:00:00.000Z"),
        };
        state.rows.push(row);
        state.created.push(row);
        if (!select) return row;
        return Object.fromEntries(
          Object.keys(select).map((key) => [key, row[key]]),
        );
      },
    },
    $transaction: (fn) => fn(db),
  };
  return { db, state };
}

test("listAdminAccounts returns only safe public fields", async () => {
  const { db } = createFakeAdminDb([
    {
      id: "admin-1",
      email: "uno@gmail.com",
      name: "Uno",
      passwordHash: "hash-secreto",
      createdAt: new Date("2026-02-03T10:00:00.000Z"),
    },
  ]);

  const accounts = await listAdminAccounts(db);
  assert.equal(accounts.length, 1);
  assert.deepEqual(Object.keys(accounts[0]).sort(), ["createdAt", "email", "id", "name"]);
  assert.equal(accounts[0].email, "uno@gmail.com");
  assert.equal(accounts[0].createdAt, "2026-02-03T10:00:00.000Z");
  assert.equal(JSON.stringify(accounts).includes("hash-secreto"), false);
});

test("createAdminAccount stores hashed password and clean lockout state", async () => {
  const { db, state } = createFakeAdminDb();
  const result = await createAdminAccount(
    db,
    { email: "  Nueva@Gmail.com ", password: "Segura123", name: " Nueva " },
  );

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.account.email, "nueva@gmail.com");
  assert.equal(state.created.length, 1);
  assert.notEqual(state.created[0].passwordHash, "Segura123");
  assert.equal(await verifyPassword("Segura123", state.created[0].passwordHash), true);
  assert.equal(state.created[0].failedLoginAttempts, 0);
  assert.equal(state.created[0].lockoutUntil, null);
  assert.equal(state.created[0].name, "Nueva");
});

test("createAdminAccount rejects duplicate email without creating account", async () => {
  const { db, state } = createFakeAdminDb([
    {
      id: "admin-1",
      email: "existente@gmail.com",
      name: null,
      passwordHash: "hash",
      failedLoginAttempts: 0,
      lockoutUntil: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    },
  ]);

  const result = await createAdminAccount(
    db,
    { email: "EXISTENTE@gmail.com", password: "Segura123" },
  );

  assert.equal(result.ok, false);
  assert.equal(state.created.length, 0);
});
