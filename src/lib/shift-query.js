const SORT_COLUMNS = {
  date: "shift_date",
  start_time: "start_time",
  fill_state: "fill_state",
};

const VALID_FILL_STATES = new Set([
  "Open",
  "Partially Filled",
  "Filled",
  "Closed",
]);

export function parseShiftQueryParams(searchParams) {
  const search = (searchParams.get("search") || "").trim();
  const programIdRaw = searchParams.get("programId");
  const programId =
    programIdRaw && Number.isInteger(Number(programIdRaw)) && Number(programIdRaw) > 0
      ? Number(programIdRaw)
      : null;

  const fillStateRaw = (searchParams.get("fillState") || "").trim();
  const fillState = VALID_FILL_STATES.has(fillStateRaw) ? fillStateRaw : null;

  const dateRaw = (searchParams.get("date") || "").trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : null;

  const sortRaw = searchParams.get("sort") || "date";
  const sortColumn = SORT_COLUMNS[sortRaw] || SORT_COLUMNS.date;

  const orderRaw = (searchParams.get("order") || "asc").toLowerCase();
  const sortOrder = orderRaw === "desc" ? "DESC" : "ASC";

  const pageRaw = Number(searchParams.get("page") || 1);
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1;

  const limitRaw = Number(searchParams.get("limit") || 10);
  const limit =
    Number.isInteger(limitRaw) && limitRaw >= 1 && limitRaw <= 50 ? limitRaw : 10;

  return {
    search,
    programId,
    fillState,
    date,
    sortColumn,
    sortOrder,
    page,
    limit,
    offset: (page - 1) * limit,
  };
}
