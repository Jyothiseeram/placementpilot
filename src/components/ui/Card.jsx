import "./Card.css";

/**
 * Reusable surface container card.
 */
function Card({
  children,
  padding = "md",
  elevated = false,
  className = "",
  as: Tag = "div",
  ...props
}) {
  const classes = [
    "pp-card",
    `pp-card--pad-${padding}`,
    elevated ? "pp-card--elevated" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag className={classes} {...props}>
      {children}
    </Tag>
  );
}

export default Card;
