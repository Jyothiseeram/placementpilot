import { useId, useState } from "react";
import "./Tooltip.css";

/**
 * Accessible hover/focus tooltip wrapper.
 */
function Tooltip({ content, children, className = "" }) {
  const tooltipId = useId();
  const [open, setOpen] = useState(false);

  return (
    <span
      className={`pp-tooltip-wrap ${className}`.trim()}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? tooltipId : undefined}>{children}</span>
      {open && content ? (
        <span id={tooltipId} role="tooltip" className="pp-tooltip">
          {content}
        </span>
      ) : null}
    </span>
  );
}

export default Tooltip;
