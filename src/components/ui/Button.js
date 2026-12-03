import Link from "next/link";

export default function Button({
  children,
  variant = "primary",
  size = "md",
  href,
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  const variantClass = `vh-btn-${variant}`;
  const sizeClass = size === "sm" ? "vh-btn-sm" : "";
  const classes = `vh-btn ${variantClass} ${sizeClass} ${className}`.trim();

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? "Loading..." : children}
    </button>
  );
}
