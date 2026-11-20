import test from "node:test";
import assert from "node:assert/strict";
import {
  GENERIC_LOGIN_ERROR,
  LOGIN_LOCKED_ERROR,
  SESSION_EXPIRED_MESSAGE,
  hashPassword,
  verifyPassword,
} from "../lib/auth/password.ts";

test("hashPassword returns hash different from plain password", async () => {
  const plain = "Secreta123!";
  const hash = await hashPassword(plain);
  assert.notEqual(hash, plain);
  assert.ok(hash.length > 20);
});

test("verifyPassword accepts correct password and rejects wrong one", async () => {
  const plain = "Secreta123!";
  const hash = await hashPassword(plain);
  assert.equal(await verifyPassword(plain, hash), true);
  assert.equal(await verifyPassword("otra-clave", hash), false);
});

test("generic login error does not reveal which field failed", () => {
  assert.equal(typeof GENERIC_LOGIN_ERROR, "string");
  assert.ok(GENERIC_LOGIN_ERROR.length > 0);
  assert.equal(/correo|usuario|email/i.test(GENERIC_LOGIN_ERROR), false);
  assert.equal(/contrase/i.test(GENERIC_LOGIN_ERROR), false);
});

test("lockout and expiration messages are informative", () => {
  assert.match(LOGIN_LOCKED_ERROR, /bloquead/i);
  assert.match(LOGIN_LOCKED_ERROR, /30/);
  assert.match(SESSION_EXPIRED_MESSAGE, /sesi[oó]n/i);
  assert.match(SESSION_EXPIRED_MESSAGE, /inactividad/i);
});
