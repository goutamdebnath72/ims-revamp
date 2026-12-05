import test from "node:test";
import assert from "node:assert/strict";
import {
  generateRestartJti,
  signRestartPass,
  verifyRestartPass,
} from "./restartPass";

test("restartPass signs and verifies a valid payload and rejects tampered or expired tokens", () => {
  process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || "unit-test-secret-key";

  const jti = generateRestartJti();
  const token = signRestartPass({
    sub: "user-123",
    jti,
    exp: Date.now() + 60_000,
  });

  const parsed = verifyRestartPass(token);
  assert.ok(parsed);
  assert.equal(parsed.sub, "user-123");
  assert.equal(parsed.jti, jti);

  // Tamper signature
  const tampered = `${token.slice(0, -4)}xxxx`;
  assert.equal(verifyRestartPass(tampered), null);

  // Expired payload
  const expired = signRestartPass({
    sub: "user-123",
    jti,
    exp: Date.now() - 1000,
  });
  assert.equal(verifyRestartPass(expired), null);
});
