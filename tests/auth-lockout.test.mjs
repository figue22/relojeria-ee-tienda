import test from "node:test";
import assert from "node:assert/strict";
import {
  getLockoutState,
  isLocked,
  registerFailedAttempt,
  registerSuccessfulAttempt,
} from "../lib/auth/lockout.ts";
import {
  LOGIN_LOCKOUT_MS,
  LOGIN_MAX_FAILED_ATTEMPTS,
} from "../lib/auth/constants.ts";

test("registerFailedAttempt reaches threshold and sets lockout 30 min from now", () => {
  const now = new Date("2026-11-19T12:00:00.000Z");
  let state = { failedAttempts: 0, lockoutUntil: null };

  for (let i = 1; i < LOGIN_MAX_FAILED_ATTEMPTS; i += 1) {
    state = registerFailedAttempt(now, state);
    assert.equal(state.failedAttempts, i);
    assert.equal(state.lockoutUntil, null);
  }

  state = registerFailedAttempt(now, state);
  assert.equal(state.failedAttempts, LOGIN_MAX_FAILED_ATTEMPTS);
  assert.deepEqual(
    state.lockoutUntil,
    new Date(now.getTime() + LOGIN_LOCKOUT_MS),
  );
  assert.equal(isLocked(now, state.lockoutUntil), true);
});

test("lockout expires after 30 minutes", () => {
  const now = new Date("2026-11-19T12:00:00.000Z");
  const lockoutUntil = new Date(now.getTime() + LOGIN_LOCKOUT_MS);

  assert.equal(
    isLocked(new Date(now.getTime() + LOGIN_LOCKOUT_MS - 1), lockoutUntil),
    true,
  );
  assert.equal(
    isLocked(new Date(now.getTime() + LOGIN_LOCKOUT_MS), lockoutUntil),
    false,
  );

  const state = getLockoutState(new Date(now.getTime() + LOGIN_LOCKOUT_MS), {
    failedAttempts: LOGIN_MAX_FAILED_ATTEMPTS,
    lockoutUntil,
  });
  assert.equal(state.locked, false);
  assert.equal(state.failedAttempts, 0);
  assert.equal(state.lockoutUntil, null);
});

test("registerSuccessfulAttempt resets attempts and lockout", () => {
  const state = registerSuccessfulAttempt();
  assert.deepEqual(state, { failedAttempts: 0, lockoutUntil: null });
});

test("registerFailedAttempt after expired lockout starts counting again", () => {
  const now = new Date("2026-11-19T12:00:00.000Z");
  const expired = {
    failedAttempts: LOGIN_MAX_FAILED_ATTEMPTS,
    lockoutUntil: new Date(now.getTime() - 1),
  };
  const state = registerFailedAttempt(now, expired);
  assert.equal(state.failedAttempts, 1);
  assert.equal(state.lockoutUntil, null);
});
