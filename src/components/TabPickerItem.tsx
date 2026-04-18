import React, { useState } from "react";
import type { TabInfo } from "../types/messages";

interface TabPickerItemProps {
  tab: TabInfo;
  selected: boolean;
  focused: boolean;
  onToggle: () => void;
}

const GlobeIcon = () => (
  <svg
    className="tabdrop-favicon-fallback"
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
    <ellipse cx="8" cy="8" rx="2.5" ry="6.5" stroke="currentColor" strokeWidth="1.2" />
    <line x1="1.5" y1="8" x2="14.5" y2="8" stroke="currentColor" strokeWidth="1.2" />
    <line x1="2.5" y1="5" x2="13.5" y2="5" stroke="currentColor" strokeWidth="1" />
    <line x1="2.5" y1="11" x2="13.5" y2="11" stroke="currentColor" strokeWidth="1" />
  </svg>
);

export function TabPickerItem({
  tab,
  selected,
  focused,
  onToggle,
}: TabPickerItemProps) {
  const [faviconError, setFaviconError] = useState(false);

  const classes = [
    "tabdrop-item",
    focused ? "focused" : "",
    selected ? "selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} onClick={onToggle} role="option" aria-selected={selected}>
      <div className="tabdrop-checkbox" aria-hidden="true" />
      {tab.favIconUrl && !faviconError ? (
        <img
          className="tabdrop-favicon"
          src={tab.favIconUrl}
          width={16}
          height={16}
          alt=""
          onError={() => setFaviconError(true)}
        />
      ) : (
        <GlobeIcon />
      )}
      <span className="tabdrop-title" title={tab.title}>
        {tab.title}
      </span>
    </div>
  );
}
