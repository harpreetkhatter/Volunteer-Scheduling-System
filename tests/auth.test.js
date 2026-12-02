import test from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from "../src/lib/session.js";

test("hashes and verifies passwords with bcrypt", async () => {
  const hash = await hashPassword("secret123");
  assert.notEqual(hash, "secret123");
  assert.equal(await verifyPassword("secret123", hash), true);
  assert.equal(await verifyPassword("wrong-pass", hash), false);
});

test("creates and verifies signed session tokens", () => {
  const user = {
    id: 1,
    name: "Alice",
    email: "alice@example.com",
    role: "coordinator",
  };

  const token = createSessionToken(user);
  const verified = verifySessionToken(token);
  assert.deepEqual(verified, user);
});

test("rejects tampered or malformed session tokens", () => {
  const token = createSessionToken({
    id: 2,
    name: "Bob",
    email: "bob@example.com",
    role: "volunteer",
  });

  const tampered = token.slice(0, -2) + "xx";
  assert.equal(verifySessionToken(tampered), null);
  assert.equal(verifySessionToken("not-a-valid-token"), null);
  assert.equal(verifySessionToken(""), null);
});
