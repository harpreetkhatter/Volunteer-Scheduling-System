export function deriveFillState({ signupCount, requiredHeadcount, isClosed }) {
  if (isClosed) {
    return "Closed";
  }
  const count = Number(signupCount) || 0;
  const required = Number(requiredHeadcount) || 1;
  if (count <= 0) {
    return "Open";
  }
  if (count < required) {
    return "Partially Filled";
  }
  return "Filled";
}

export function validateShiftInput(body) {
  const shiftDate = typeof body.shiftDate === "string" ? body.shiftDate.trim() : "";
  const startTime = typeof body.startTime === "string" ? body.startTime.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const durationMinutes = Number(body.durationMinutes);
  const requiredHeadcount = Number(body.requiredHeadcount);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(shiftDate)) {
    return { ok: false, error: "Valid shift date (YYYY-MM-DD) is required" };
  }
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(startTime)) {
    return { ok: false, error: "Valid start time (HH:MM) is required" };
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    return { ok: false, error: "Duration must be a positive number of minutes" };
  }
  if (!location) {
    return { ok: false, error: "Location is required" };
  }
  if (!Number.isInteger(requiredHeadcount) || requiredHeadcount <= 0) {
    return { ok: false, error: "Required headcount must be at least 1" };
  }

  return {
    ok: true,
    values: {
      shiftDate,
      startTime: startTime.slice(0, 5),
      durationMinutes,
      location,
      requiredHeadcount,
    },
  };
}

function toEpochMs(shiftDate, startTime) {
  const [year, month, day] = shiftDate.split("-").map(Number);
  const [hour, minute] = startTime.split(":").map(Number);
  return Date.UTC(year, month - 1, day, hour, minute);
}

export function shiftsOverlap(shiftA, shiftB) {
  const startA = toEpochMs(shiftA.shift_date, shiftA.start_time);
  const endA = startA + Number(shiftA.duration_minutes) * 60 * 1000;
  const startB = toEpochMs(shiftB.shift_date, shiftB.start_time);
  const endB = startB + Number(shiftB.duration_minutes) * 60 * 1000;
  return startA < endB && startB < endA;
}

export function hasShiftEnded(shift, now = new Date()) {
  const start = new Date(`${shift.shift_date}T${shift.start_time}:00`).getTime();
  const end = start + Number(shift.duration_minutes) * 60 * 1000;
  return end <= now.getTime();
}
