const VARIANT_MAP = {
  Open: "vh-badge-open",
  "Partially Filled": "vh-badge-partial",
  Filled: "vh-badge-filled",
  Closed: "vh-badge-closed",
  Archived: "vh-badge-archived",
  Urgent: "vh-badge-urgent",
  Peach: "vh-badge-peach",
};

export default function Badge({ status, variant, children, className = "" }) {
  const key = variant || status;
  const styleClass = VARIANT_MAP[key] || "vh-badge-closed";
  return (
    <span className={`vh-badge ${styleClass} ${className}`.trim()}>
      {children ?? status}
    </span>
  );
}
