"use client";

const STATUS_ITEMS = [
  { key: "Open", label: "Open", color: "#526d82" },
  { key: "Partially Filled", label: "Partially Filled", color: "#e59a54" },
  { key: "Filled", label: "Filled", color: "#3d9970" },
  { key: "Closed", label: "Closed", color: "#9fb3c3" },
];

export default function ShiftDonutChart({ byFillState = {} }) {
  const total = STATUS_ITEMS.reduce(
    (sum, item) => sum + (byFillState[item.key] || 0),
    0
  );

  const size = 156;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulatedOffset = 0;

  return (
    <div className="donut-wrap">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="Shift status breakdown"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#eef2f6"
          strokeWidth={strokeWidth}
        />

        {total > 0 &&
          STATUS_ITEMS.map((item) => {
            const count = byFillState[item.key] || 0;
            if (count === 0) return null;
            const segmentLength = (count / total) * circumference;
            const dashArray = `${segmentLength} ${circumference - segmentLength}`;
            const dashOffset = -accumulatedOffset;
            accumulatedOffset += segmentLength;

            return (
              <circle
                key={item.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}

        <text
          x="50%"
          y="47%"
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="#30495c"
        >
          {total}
        </text>
        <text
          x="50%"
          y="62%"
          textAnchor="middle"
          fontSize="11"
          fill="#778a99"
        >
          Total shifts
        </text>
      </svg>

      <div className="donut-legend">
        {STATUS_ITEMS.map((item) => (
          <div key={item.key} className="donut-legend-row">
            <span className="donut-legend-left">
              <span
                className="donut-dot"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </span>
            <strong>{byFillState[item.key] || 0}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
