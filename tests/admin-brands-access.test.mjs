import test from "node:test";
import assert from "node:assert/strict";
import { canAccessAdmin } from "../lib/auth/access.ts";

test("brand admin access is rejected without session", () => {
  assert.equal(canAccessAdmin(null, new Date()).allowed, false);
  assert.equal(canAccessAdmin(undefined, new Date()).allowed, false);
});
