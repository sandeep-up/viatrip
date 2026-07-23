import { Link } from "react-router-dom";

/**
 * Reusable button. Accepts either `to` (renders a router Link) or `href`
 * (renders an anchor). Falls back to a native <button> otherwise.
 */
const variants = {
  primary:
    "bg-saffron-500 text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] hover:-translate-y-0.5 hover:bg-saffron-600",
  outline:
    "border border-ink-900/15 text-ink-900 hover:border-saffron-500 hover:text-saffron-600",
  ghost: "text-ink-900 hover:text-saffron-600",
  invert:
    "border border-white/40 bg-white/5 text-white backdrop-blur-sm hover:border-white/70 hover:bg-white/10",
  gold: "bg-gold-400 text-ink-900 hover:bg-gold-500",
};

const sizes = {
  sm: "px-4 py-2 text-xs",
  md: "px-6 py-3 text-sm",
  lg: "px-8 py-4 text-base",
};

function Button({
  variant = "primary",
  size = "md",
  to,
  href,
  type = "button",
  className = "",
  children,
  ...rest
}) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-wide transition-all duration-200 ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`;

  if (to) return <Link to={to} className={classes} {...rest}>{children}</Link>;
  if (href) return <a href={href} className={classes} {...rest}>{children}</a>;
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}

export default Button;
