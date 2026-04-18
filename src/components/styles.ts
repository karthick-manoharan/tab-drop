/**
 * Self-contained CSS injected into the Shadow DOM.
 *
 * `:host` is the correct selector for CSS custom properties in shadow DOM —
 * `:root` refers to the document <html> and has no effect inside a shadow tree.
 */
export const CSS = `
  /* Reset on the shadow host itself */
  :host {
    all: initial;
    display: block;

    /* Light mode custom properties */
    --td-bg:           #ffffff;
    --td-bg-hover:     #f5f5f5;
    --td-bg-selected:  #eef2ff;
    --td-bg-focused:   #e0e7ff;
    --td-border:       #d1d5db;
    --td-primary:      #4f46e5;
    --td-primary-dark: #3730a3;
    --td-text:         #111827;
    --td-text-muted:   #6b7280;
    --td-check-tick:   #ffffff;
    --td-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.12),
      0 10px 20px -4px rgba(0, 0, 0, 0.1);
    --td-font: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  }

  @media (prefers-color-scheme: dark) {
    :host {
      --td-bg:           #1e1e2e;
      --td-bg-hover:     #2a2a3e;
      --td-bg-selected:  #2d2f5e;
      --td-bg-focused:   #353569;
      --td-border:       #3f3f5a;
      --td-primary:      #818cf8;
      --td-primary-dark: #6366f1;
      --td-text:         #e5e7eb;
      --td-text-muted:   #9ca3af;
      --td-shadow:
        0 4px 6px -1px rgba(0, 0, 0, 0.4),
        0 10px 20px -4px rgba(0, 0, 0, 0.35);
    }
  }

  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  @keyframes tabdrop-enter {
    from { opacity: 0; transform: scale(0.95) translateY(-4px); }
    to   { opacity: 1; transform: scale(1)    translateY(0);    }
  }

  @keyframes tabdrop-exit {
    from { opacity: 1; transform: scale(1)    translateY(0);    }
    to   { opacity: 0; transform: scale(0.95) translateY(-4px); }
  }

  /* ─── Picker container ───────────────────────────────────────── */
  .tabdrop-picker {
    position: fixed;               /* CRITICAL: positions relative to viewport */
    z-index: 2147483647;
    outline: none;                 /* suppress focus ring on the container div */
    font-family: var(--td-font);
    font-size: 13px;
    line-height: 1.5;
    color: var(--td-text);
    background: var(--td-bg);
    border: 1.5px solid var(--td-border);
    border-radius: 12px;
    box-shadow: var(--td-shadow);
    width: 460px;
    max-width: calc(100vw - 24px);
    overflow: hidden;
    pointer-events: auto;
    user-select: none;
    -webkit-user-select: none;
    animation: tabdrop-enter 0.15s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .tabdrop-picker.exiting {
    animation: tabdrop-exit 0.12s cubic-bezier(0.4, 0, 1, 1) both;
    pointer-events: none;
  }

  /* ─── Search bar ─────────────────────────────────────────────── */
  .tabdrop-search {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--td-border);
    background: var(--td-bg);
  }

  .tabdrop-search-icon {
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    color: var(--td-text-muted);
    opacity: 0.8;
  }

  .tabdrop-search-input {
    flex: 1;
    min-width: 0;
    font-family: var(--td-font);
    font-size: 13px;
    color: var(--td-text);
    background: transparent;
    border: none;
    outline: none;
    caret-color: var(--td-primary);
  }

  .tabdrop-search-input::placeholder {
    color: var(--td-text-muted);
    opacity: 0.75;
  }

  /* ─── Tab list ───────────────────────────────────────────────── */
  .tabdrop-list {
    max-height: 280px;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 6px;
    background: var(--td-bg);
  }

  .tabdrop-list::-webkit-scrollbar {
    width: 5px;
  }
  .tabdrop-list::-webkit-scrollbar-track {
    background: transparent;
  }
  .tabdrop-list::-webkit-scrollbar-thumb {
    background: var(--td-border);
    border-radius: 3px;
  }

  .tabdrop-empty {
    padding: 28px 16px;
    text-align: center;
    color: var(--td-text-muted);
    font-size: 12px;
  }

  /* ─── Individual tab row ─────────────────────────────────────── */
  .tabdrop-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.1s;
    background: transparent;
  }

  .tabdrop-item:hover {
    background: var(--td-bg-hover);
  }

  .tabdrop-item.focused {
    background: var(--td-bg-focused);
    outline: 2px solid var(--td-primary);
    outline-offset: -2px;
  }

  /* Selected row tint */
  .tabdrop-item.selected {
    background: var(--td-bg-selected);
  }

  .tabdrop-item.selected:hover {
    background: var(--td-bg-focused);
  }

  /* ─── Checkbox ───────────────────────────────────────────────── */
  .tabdrop-checkbox {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    border: 2px solid var(--td-border);
    border-radius: 4px;
    background: var(--td-bg);
    position: relative;
    transition: background 0.12s, border-color 0.12s;
  }

  .tabdrop-item.selected .tabdrop-checkbox {
    background: var(--td-primary);
    border-color: var(--td-primary);
  }

  /* Checkmark drawn via pseudo-element */
  .tabdrop-item.selected .tabdrop-checkbox::after {
    content: "";
    position: absolute;
    left: 3px;
    top: 0px;
    width: 5px;
    height: 9px;
    border: 2px solid var(--td-check-tick);
    border-top: none;
    border-left: none;
    transform: rotate(45deg);
  }

  /* ─── Favicon ────────────────────────────────────────────────── */
  .tabdrop-favicon {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    border-radius: 3px;
    object-fit: contain;
    display: block;
  }

  .tabdrop-favicon-fallback {
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    color: var(--td-text-muted);
    display: block;
  }

  /* ─── Title text ─────────────────────────────────────────────── */
  .tabdrop-title {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--td-text);
    font-size: 13px;
  }

  /* ─── Footer ─────────────────────────────────────────────────── */
  .tabdrop-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 12px;
    border-top: 1px solid var(--td-border);
    background: var(--td-bg);
  }

  .tabdrop-count {
    font-size: 11px;
    color: var(--td-text-muted);
    flex-shrink: 0;
  }

  .tabdrop-actions {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  /* ─── Buttons ────────────────────────────────────────────────── */
  .tabdrop-btn {
    font-family: var(--td-font);
    font-size: 12px;
    font-weight: 500;
    border-radius: 7px;
    padding: 5px 12px;
    cursor: pointer;
    transition: background 0.1s, opacity 0.15s;
    pointer-events: auto;
    white-space: nowrap;
    border: none;
    outline: none;
  }

  .tabdrop-btn-cancel {
    background: transparent;
    color: var(--td-text-muted);
    border: 1.5px solid var(--td-border);
  }

  .tabdrop-btn-cancel:hover {
    background: var(--td-bg-hover);
    color: var(--td-text);
  }

  .tabdrop-btn-confirm {
    background: var(--td-primary);
    color: #ffffff;
  }

  .tabdrop-btn-confirm:hover:not(:disabled) {
    background: var(--td-primary-dark);
  }

  .tabdrop-btn-confirm:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .tabdrop-btn kbd {
    font-family: var(--td-font);
    font-size: 10px;
    font-weight: 500;
    margin-left: 5px;
    border-radius: 4px;
    padding: 1px 5px;
    opacity: 0.85;
  }

  .tabdrop-btn-cancel kbd {
    background: var(--td-border);
    color: var(--td-text-muted);
  }

  .tabdrop-btn-confirm kbd {
    background: rgba(255, 255, 255, 0.22);
    color: #ffffff;
  }
`;
