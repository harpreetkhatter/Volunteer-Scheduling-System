import test from "node:test";
import assert from "node:assert/strict";
import { deriveFillState, validateShiftInput } from "../src/lib/shift-utils.js";

test("deriveFillState computes Open, Partially Filled, Filled, and Closed", () => {
  assert.equal(
    deriveFillState({ signupCount: 0, requiredHeadcount: 3, isClosed: false }),
    "Open"
  );
  assert.equal(
    deriveFillState({ signupCount: 1, requiredHeadcount: 3, isClosed: false }),
    "Partially Filled"
  );
  assert.equal(
    deriveFillState({ signupCount: 3, requiredHeadcount: 3, isClosed: false }),
    "Filled"
  );
  assert.equal(
    deriveFillState({ signupCount: 1, requiredHeadcount: 3, isClosed: true }),
    "Closed"
  );
});

test("validateShiftInput accepts valid shift data", () => {
  const res = validateShiftInput({
    shiftDate: "2026-12-10",
    startTime: "09:30",
    durationMinutes: 120,
    location: "Main Hall",
    requiredHeadcount: 4,
  });

  assert.equal(res.ok, true);
  assert.deepEqual(res.values, {
    shiftDate: "2026-12-10",
    startTime: "09:30",
    durationMinutes: 120,
    location: "Main Hall",
    requiredHeadcount: 4,
  });
});

test("validateShiftInput rejects invalid fields", () => {
  assert.equal(
    validateShiftInput({
      shiftDate: "bad-date",
      startTime: "09:00",
      durationMinutes: 60,
      location: "Hall",
      requiredHeadcount: 2,
    }).ok,
    false
  );

  assert.equal(
    validateShiftInput({
      shiftDate: "2026-12-10",
      startTime: "09:00",
      durationMinutes: 0,
      location: "Hall",
      requiredHeadcount: 2,
    }).ok,
    false
  );

  assert.equal(
    validateShiftInput({
      shiftDate: "2026-12-10",
      startTime: "09:00",
      durationMinutes: 60,
      location: "   ",
      requiredHeadcount: 2,
    }).ok,
    false
  );
});
