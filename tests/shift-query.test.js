import test from "node:test";
import assert from "node:assert/strict";
import { parseShiftQueryParams } from "../src/lib/shift-query.js";

test("parseShiftQueryParams applies safe defaults", () => {
  const params = new URLSearchParams();
  const parsed = parseShiftQueryParams(params);

  assert.deepEqual(parsed, {
    search: "",
    programId: null,
    fillState: null,
    date: null,
    sortColumn: "shift_date",
    sortOrder: "ASC",
    page: 1,
    limit: 10,
    offset: 0,
  });
});

test("parseShiftQueryParams parses filters and rejects invalid sort columns", () => {
  const params = new URLSearchParams({
    search: "  pantry ",
    programId: "3",
    fillState: "Partially Filled",
    date: "2026-12-10",
    sort: "DROP TABLE shifts",
    order: "desc",
    page: "2",
    limit: "15",
  });

  const parsed = parseShiftQueryParams(params);
  assert.deepEqual(parsed, {
    search: "pantry",
    programId: 3,
    fillState: "Partially Filled",
    date: "2026-12-10",
    sortColumn: "shift_date",
    sortOrder: "DESC",
    page: 2,
    limit: 15,
    offset: 15,
  });
});
