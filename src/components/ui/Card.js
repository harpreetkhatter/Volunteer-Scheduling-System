export default function Card({
  title,
  subtitle,
  action,
  children,
  className = "",
}) {
  return (
    <section className={`vh-card ${className}`.trim()}>
      {(title || action) && (
        <div className="vh-card-header">
          <div>
            {title && <h2 className="vh-card-title" style={{ marginBottom: 0 }}>{title}</h2>}
            {subtitle && <p className="vh-card-subtitle">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
