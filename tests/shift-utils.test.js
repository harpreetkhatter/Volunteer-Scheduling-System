import test from "node:test";
import assert from "node:assert/strict";
import {
  deriveFillState,
  validateShiftInput,
  shiftsOverlap,
  hasShiftEnded,
} from "../src/lib/shift-utils.js";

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

test("shiftsOverlap detects overlapping, back-to-back, and separate shifts", () => {
  const morning = {
    shift_date: "2026-12-10",
    start_time: "09:00",
    duration_minutes: 120,
  };
  const overlapping = {
    shift_date: "2026-12-10",
    start_time: "10:30",
    duration_minutes: 60,
  };
  const backToBack = {
    shift_date: "2026-12-10",
    start_time: "11:00",
    duration_minutes: 60,
  };
  const nextDay = {
    shift_date: "2026-12-11",
    start_time: "09:00",
    duration_minutes: 120,
  };

  assert.equal(shiftsOverlap(morning, overlapping), true);
  assert.equal(shiftsOverlap(morning, backToBack), false);
  assert.equal(shiftsOverlap(morning, nextDay), false);
});

test("hasShiftEnded checks whether shift end time has passed", () => {
  const shift = {
    shift_date: "2026-12-10",
    start_time: "09:00",
    duration_minutes: 120,
  };

  const beforeEnd = new Date("2026-12-10T10:30:00");
  const atEnd = new Date("2026-12-10T11:00:00");
  const afterEnd = new Date("2026-12-10T12:00:00");

  assert.equal(hasShiftEnded(shift, beforeEnd), false);
  assert.equal(hasShiftEnded(shift, atEnd), true);
  assert.equal(hasShiftEnded(shift, afterEnd), true);
});
