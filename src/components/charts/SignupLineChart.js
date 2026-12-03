"use client";

export default function SignupLineChart({ data = [] }) {
  if (data.length === 0) {
    return (
      <div className="empty-state-box">No signup activity recorded yet.</div>
    );
  }

  const width = 520;
  const height = 210;
  const padLeft = 34;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 32;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;
  const maxVal = Math.max(4, ...data.map((d) => d.signup_count));

  const points = data.map((item, idx) => {
    const x =
      data.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (data.length - 1)) * plotWidth;
    const y = padTop + plotHeight - (item.signup_count / maxVal) * plotHeight;
    return { x, y, ...item };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${
    padTop + plotHeight
  } L ${points[0].x} ${padTop + plotHeight} Z`;

  const yTicks = [0, Math.ceil(maxVal / 2), maxVal];

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", minWidth: 340, display: "block" }}
        role="img"
        aria-label="Signups per week over the last eight weeks"
      >
        <defs>
          <linearGradient id="dustyBlueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#526d82" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#526d82" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padTop + plotHeight - (tick / maxVal) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e5eaf0"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#778a99"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#dustyBlueFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="#526d82"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((pt) => (
          <g key={pt.week_label}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r="4.5"
              fill="#ffffff"
              stroke="#526d82"
              strokeWidth="2.5"
            />
            <text
              x={pt.x}
              y={pt.y - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#30495c"
            >
              {pt.signup_count}
            </text>
            <text
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              fontSize="11"
              fill="#778a99"
            >
              {pt.week_label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
