import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import type { TabInfo } from "../types/messages";
import { TabPickerItem } from "./TabPickerItem";

interface TabPickerProps {
  tabs: TabInfo[];
  caretRect: DOMRect;
  onConfirm: (selected: TabInfo[]) => void;
  onCancel: () => void;
  onForwardKey?: (key: string) => void;
  exiting?: boolean;
  onExitComplete?: () => void;
}

const PICKER_WIDTH = 480;
const PICKER_APPROX_HEIGHT = 380;

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform);

const confirmHint = isMac ? "⌘↵" : "Ctrl+↵";

const SearchIcon = () => (
  <svg
    className="tabdrop-search-icon"
    viewBox="0 0 14 14"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4" />
    <line
      x1="9.5" y1="9.5" x2="13" y2="13"
      stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"
    />
  </svg>
);

export function TabPicker({ tabs, caretRect, onConfirm, onCancel, onForwardKey, exiting, onExitComplete }: TabPickerProps) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  // Start at the first item in list mode so the user can navigate immediately.
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [inListMode, setInListMode] = useState(true);
  const [query, setQuery] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filteredTabs = useMemo(
    () =>
      query.trim() === ""
        ? tabs
        : tabs.filter(
            (t) =>
              t.title.toLowerCase().includes(query.toLowerCase()) ||
              t.url.toLowerCase().includes(query.toLowerCase())
          ),
    [tabs, query]
  );

  // Clamp focused index when the filtered list shrinks
  useEffect(() => {
    setFocusedIndex((i) => Math.min(i, Math.max(0, filteredTabs.length - 1)));
  }, [filteredTabs.length]);

  // Focus the container via requestAnimationFrame to win any race where the LLM
  // page re-grabs focus after the \tab input event completes.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      containerRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Exit animation: let CSS play, then notify parent to unmount.
  useEffect(() => {
    if (!exiting || !onExitComplete) return;
    const timer = setTimeout(onExitComplete, 130);
    return () => clearTimeout(timer);
  }, [exiting, onExitComplete]);

  // Scroll the focused row into view
  useEffect(() => {
    if (!inListMode || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(".tabdrop-item.focused");
    el?.scrollIntoView({ block: "nearest" });
  }, [focusedIndex, inListMode]);

  const toggleTab = useCallback((id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelected(new Set(filteredTabs.map((t) => t.id)));
  }, [filteredTabs]);

  const confirm = useCallback(() => {
    onConfirm(filteredTabs.filter((t) => selected.has(t.id)));
  }, [filteredTabs, selected, onConfirm]);

  /**
   * All keyboard handling lives here — no separate handler on the search input.
   *
   * Navigation model:
   *   ArrowDown        — move focus down (already at first item on open)
   *   ArrowUp          — move focus up; at index 0 → go back to search input
   *   Enter            — toggle selection of the focused row (list mode)
   *   Cmd/Ctrl+Enter   — confirm / insert all selected tabs
   *   Space            — toggle focused row (only in list mode; search mode = type space)
   *   Escape           — cancel and close (also handled at shield level as fallback)
   *   Cmd/Ctrl+A       — select all visible tabs
   *   Printable char   — if container itself is focused, forward to search input
   */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const withMeta = e.ctrlKey || e.metaKey;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setInListMode(true);
          setFocusedIndex((i) => Math.min(i + 1, filteredTabs.length - 1));
          // Move focus back to container if search input stole it
          if (document.activeElement !== containerRef.current) {
            containerRef.current?.focus({ preventScroll: true });
          }
          break;

        case "ArrowUp":
          e.preventDefault();
          if (!inListMode || focusedIndex === 0) {
            setInListMode(false);
            searchRef.current?.focus();
          } else {
            setFocusedIndex((i) => Math.max(i - 1, 0));
          }
          break;

        case "Enter":
          e.preventDefault();
          if (withMeta) {
            confirm();
          } else if (inListMode && filteredTabs[focusedIndex]) {
            toggleTab(filteredTabs[focusedIndex].id);
          }
          break;

        case " ":
          if (inListMode) {
            e.preventDefault();
            if (filteredTabs[focusedIndex]) {
              toggleTab(filteredTabs[focusedIndex].id);
            }
          }
          // If not in list mode, space types into the search input normally
          break;

        case "Escape":
          e.preventDefault();
          onCancel();
          break;

        case "a":
        case "A":
          if (withMeta) {
            e.preventDefault();
            selectAll();
          }
          break;

        default:
          // If the container itself has DOM focus (not a child input), and the user
          // types a printable character, close the picker and forward it to the editor.
          // This handles cases like "\tabs" where the user continues typing.
          if (
            e.key.length === 1 &&
            !withMeta &&
            !e.altKey &&
            e.target === containerRef.current
          ) {
            e.preventDefault();
            onForwardKey?.(e.key);
          }
          break;
      }
    },
    [filteredTabs, focusedIndex, inListMode, toggleTab, confirm, onCancel, selectAll]
  );

  const style = useMemo((): React.CSSProperties => {
    const spaceAbove = caretRect.top;
    const spaceBelow = window.innerHeight - caretRect.bottom;
    const showAbove = spaceAbove > spaceBelow && spaceAbove >= PICKER_APPROX_HEIGHT;

    const left = Math.max(
      8,
      Math.min(caretRect.left, window.innerWidth - PICKER_WIDTH - 16)
    );

    const base: React.CSSProperties = { position: "fixed", left, width: PICKER_WIDTH };
    return showAbove
      ? { ...base, bottom: window.innerHeight - caretRect.top + 8 }
      : { ...base, top: caretRect.bottom + 8 };
  }, [caretRect]);

  return (
    <div
      ref={containerRef}
      className={`tabdrop-picker${exiting ? " exiting" : ""}`}
      style={style}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      role="listbox"
      aria-label="Select tabs to insert"
      aria-multiselectable="true"
    >
      {/* Search */}
      <div className="tabdrop-search">
        <SearchIcon />
        <input
          ref={searchRef}
          className="tabdrop-search-input"
          type="text"
          placeholder="Search tabs… or start typing"
          value={query}
          aria-label="Filter tabs"
          onChange={(e) => {
            setQuery(e.target.value);
            setFocusedIndex(0);
            setInListMode(false);
          }}
          onFocus={() => setInListMode(false)}
          onKeyDown={(e) => {
            // ArrowDown from search → enter list mode at index 0
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setInListMode(true);
              setFocusedIndex(0);
              containerRef.current?.focus({ preventScroll: true });
            }
          }}
        />
      </div>

      {/* List */}
      <div className="tabdrop-list" ref={listRef}>
        {filteredTabs.length === 0 ? (
          <div className="tabdrop-empty">No tabs match your search</div>
        ) : (
          filteredTabs.map((tab, idx) => (
            <TabPickerItem
              key={tab.id}
              tab={tab}
              selected={selected.has(tab.id)}
              focused={inListMode && idx === focusedIndex}
              onToggle={() => {
                toggleTab(tab.id);
                setFocusedIndex(idx);
                setInListMode(true);
                containerRef.current?.focus({ preventScroll: true });
              }}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="tabdrop-footer">
        <span className="tabdrop-count">
          {selected.size > 0
            ? `${selected.size} tab${selected.size === 1 ? "" : "s"} selected`
            : "No selection"}
        </span>
        <div className="tabdrop-actions">
          <button className="tabdrop-btn tabdrop-btn-cancel" onClick={onCancel}>
            Cancel <kbd>Esc</kbd>
          </button>
          <button
            className="tabdrop-btn tabdrop-btn-confirm"
            onClick={confirm}
            disabled={selected.size === 0}
          >
            Insert tabs <kbd>{confirmHint}</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
