import "./IconButton.css";

/**
 * Accessible icon-only button requiring an aria-label.
 */
function IconButton({
  icon,
  label,
  variant = "ghost",
  size = "md",
  type = "button",
  className = "",
  ...props
}) {
  const classes = [
    "pp-icon-btn",
    `pp-icon-btn--${variant}`,
    `pp-icon-btn--${size}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      aria-label={label}
      title={props.title || label}
      {...props}
    >
      {icon}
    </button>
  );
}

export default IconButton;
