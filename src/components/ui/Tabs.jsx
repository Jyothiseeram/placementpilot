import { useId, useRef, useState } from "react";
import "./Tabs.css";

/**
 * Accessible Tabs component supporting ArrowLeft, ArrowRight, Home, and End keys.
 */
function Tabs({
  items = [],
  value,
  defaultValue,
  onChange,
  label = "Sections",
  className = "",
}) {
  const baseId = useId();
  const initial = defaultValue ?? items[0]?.value ?? "";
  const [internalValue, setInternalValue] = useState(initial);
  const tabRefs = useRef([]);

  const activeValue = value !== undefined ? value : internalValue;

  const selectTab = (nextValue) => {
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    onChange?.(nextValue);
  };

  const handleKeyDown = (event, index) => {
    if (items.length === 0) return;
    let nextIndex = null;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = items[nextIndex];
      selectTab(target.value);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const activeItem = items.find((item) => item.value === activeValue) || items[0];

  return (
    <div className={`pp-tabs ${className}`.trim()}>
      <div className="pp-tabs__list" role="tablist" aria-label={label}>
        {items.map((item, index) => {
          const isSelected = item.value === activeItem?.value;
          const tabId = `${baseId}-tab-${item.value}`;
          const panelId = `${baseId}-panel-${item.value}`;

          return (
            <button
              key={item.value}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              className={`pp-tabs__tab ${isSelected ? "pp-tabs__tab--active" : ""}`}
              onClick={() => selectTab(item.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {activeItem ? (
        <div
          id={`${baseId}-panel-${activeItem.value}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeItem.value}`}
          className="pp-tabs__panel"
        >
          {activeItem.content}
        </div>
      ) : null}
    </div>
  );
}

export default Tabs;
