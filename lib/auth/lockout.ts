import { LOGIN_LOCKOUT_MS, LOGIN_MAX_FAILED_ATTEMPTS } from "./constants.ts";

export type LockoutState = {
  failedAttempts: number;
  lockoutUntil: Date | null;
};

export function isLocked(now: Date, lockoutUntil: Date | null): boolean {
  return lockoutUntil !== null && now.getTime() < lockoutUntil.getTime();
}

export function getLockoutState(
  now: Date,
  state: { failedAttempts: number; lockoutUntil: Date | null },
): LockoutState & { locked: boolean } {
  const locked = isLocked(now, state.lockoutUntil);
  if (!locked && state.lockoutUntil !== null) {
    return { locked: false, failedAttempts: 0, lockoutUntil: null };
  }
  return {
    locked,
    failedAttempts: state.failedAttempts,
    lockoutUntil: state.lockoutUntil,
  };
}

export function registerFailedAttempt(
  now: Date,
  state: { failedAttempts: number; lockoutUntil: Date | null },
  options?: { threshold?: number; lockoutMs?: number },
): LockoutState {
  const threshold = options?.threshold ?? LOGIN_MAX_FAILED_ATTEMPTS;
  const lockoutMs = options?.lockoutMs ?? LOGIN_LOCKOUT_MS;

  const current = getLockoutState(now, state);
  if (current.locked) {
    return {
      failedAttempts: current.failedAttempts,
      lockoutUntil: current.lockoutUntil,
    };
  }

  const failedAttempts = current.failedAttempts + 1;
  if (failedAttempts >= threshold) {
    return {
      failedAttempts,
      lockoutUntil: new Date(now.getTime() + lockoutMs),
    };
  }
  return { failedAttempts, lockoutUntil: null };
}

export function registerSuccessfulAttempt(): LockoutState {
  return { failedAttempts: 0, lockoutUntil: null };
}
