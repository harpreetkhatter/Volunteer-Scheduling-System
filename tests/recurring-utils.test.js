import test from "node:test";
import assert from "node:assert/strict";
import { getMatchingDates, buildRosterCsv } from "../src/lib/recurring-utils.js";

test("getMatchingDates returns all matching weekdays in range", () => {
  // 2026-12-06 is Sunday (0), 2026-12-13 is Sunday (0), 2026-12-20 is Sunday (0)
  const dates = getMatchingDates({
    startDate: "2026-12-05",
    endDate: "2026-12-20",
    dayOfWeek: 0,
  });

  assert.deepEqual(dates, ["2026-12-06", "2026-12-13", "2026-12-20"]);
});

test("buildRosterCsv formats headers, hours, and escaped fields", () => {
  const csv = buildRosterCsv([
    {
      name: 'Doe, "Jane"',
      email: "jane@example.com",
      signup_count: 2,
      total_minutes: 150,
    },
    {
      name: "Bob",
      email: "bob@example.com",
      signup_count: 0,
      total_minutes: 0,
    },
  ]);

  assert.equal(
    csv,
    'Volunteer Name,Email,Signups,Total Hours\n"Doe, ""Jane""",jane@example.com,2,2.50\nBob,bob@example.com,0,0.00'
  );
});
