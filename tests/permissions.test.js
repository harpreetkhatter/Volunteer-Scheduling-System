import test from "node:test";
import assert from "node:assert/strict";
import { checkAuth, checkCoordinator } from "../src/lib/permissions.js";

test("checkAuth rejects unauthenticated user with 401", () => {
  const result = checkAuth(null);
  assert.equal(result.ok, false);
  assert.equal(result.status, 401);
});

test("checkAuth allows any signed-in user", () => {
  const user = { id: 1, role: "volunteer" };
  const result = checkAuth(user);
  assert.equal(result.ok, true);
  assert.equal(result.user, user);
});

test("checkCoordinator rejects unauthenticated user with 401", () => {
  const result = checkCoordinator(null);
  assert.equal(result.ok, false);
  assert.equal(result.status, 401);
});

test("checkCoordinator rejects volunteer with 403", () => {
  const result = checkCoordinator({ id: 2, role: "volunteer" });
  assert.equal(result.ok, false);
  assert.equal(result.status, 403);
});

test("checkCoordinator allows coordinator", () => {
  const coordinator = { id: 3, role: "coordinator" };
  const result = checkCoordinator(coordinator);
  assert.equal(result.ok, true);
  assert.equal(result.user, coordinator);
});
