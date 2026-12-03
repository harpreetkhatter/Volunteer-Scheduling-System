function parseUtcDate(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getMatchingDates({ startDate, endDate, dayOfWeek }) {
  const start = parseUtcDate(startDate);
  const end = parseUtcDate(endDate);
  const dates = [];

  for (
    let cur = new Date(start.getTime());
    cur.getTime() <= end.getTime();
    cur.setUTCDate(cur.getUTCDate() + 1)
  ) {
    if (cur.getUTCDay() === dayOfWeek) {
      dates.push(formatUtcDate(cur));
    }
  }

  return dates;
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildRosterCsv(rows) {
  const header = "Volunteer Name,Email,Signups,Total Hours";
  const lines = rows.map((row) => {
    const hours = ((Number(row.total_minutes) || 0) / 60).toFixed(2);
    return [
      escapeCsvCell(row.name),
      escapeCsvCell(row.email),
      escapeCsvCell(row.signup_count || 0),
      escapeCsvCell(hours),
    ].join(",");
  });
  return [header, ...lines].join("\n");
}
