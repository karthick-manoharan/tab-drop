import React from "react";
import { createRoot, type Root } from "react-dom/client";

import {
  installKeyboardShield,
  installBubbleShield,
  setShieldActive,
  setEscapeCallback,
  setOutsideClickCallback,
} from "./keyboardShield";
import {
  installTriggerDetector,
  setTriggerKeyword,
  getFullTrigger,
  getElementText,
} from "./triggerDetector";
import { getCaretRect } from "./caretPosition";
import { removeBackslashTab, insertTabReferences } from "./textMutator";
import { TabPicker } from "../components/TabPicker";
import { CSS } from "../components/styles";
import { getSettings } from "../utils/storage";
import { isDomainEnabled } from "../utils/domain";
import type { TabInfo, GetTabsResponse } from "../types/messages";
import { STORAGE_KEY } from "../types/settings";

// ─── State ───────────────────────────────────────────────────────────────────

let isEnabled = false;
let pickerOpen = false;
let pickerExiting = false;
let activeElement: HTMLElement | null = null;
let savedCaretRect: DOMRect | null = null;
let savedTabs: TabInfo[] = [];
let root: Root | null = null;
let shadowHostEl: HTMLElement | null = null;
let textMonitorCleanup: (() => void) | null = null;

// ─── Tier-1 shield registered before any page script ─────────────────────────
installKeyboardShield();

// ─── Domain gate ─────────────────────────────────────────────────────────────

async function updateEnabled(): Promise<void> {
  const settings = await getSettings();
  isEnabled = isDomainEnabled(location.hostname, settings.enabledDomains);
  setTriggerKeyword(settings.triggerKeyword);
}

// ─── Trigger detector ────────────────────────────────────────────────────────

installTriggerDetector((el) => {
  if (!isEnabled) return;

  // If picker is exiting and user typed trigger again, re-open immediately.
  if (pickerOpen || pickerExiting) return;

  // Capture caret position SYNCHRONOUSLY — must happen before any await
  savedCaretRect = getCaretRect();
  activeElement = el;

  chrome.runtime.sendMessage(
    { type: "GET_TABS" },
    (response: GetTabsResponse | undefined) => {
      if (!response?.tabs) return;
      openPicker(response.tabs);
    }
  );
});

// ─── Text monitor ─────────────────────────────────────────────────────────────
// While the picker is open, watch the active editor's input events.
// If the text no longer ends with the full trigger (e.g. user deleted a char
// or the trigger was partially cleared), close with animation.

function startTextMonitor(): void {
  stopTextMonitor();

  function handleInput(e: Event): void {
    if (!pickerOpen || pickerExiting) return;
    const target = e.target as HTMLElement | null;
    if (!target || target !== activeElement) return;

    const text = getElementText(target);
    if (!text.endsWith(getFullTrigger())) {
      closePickerAnimated();
    }
  }

  document.addEventListener("input", handleInput, true);
  textMonitorCleanup = () =>
    document.removeEventListener("input", handleInput, true);
}

function stopTextMonitor(): void {
  textMonitorCleanup?.();
  textMonitorCleanup = null;
}

// ─── Picker lifecycle ────────────────────────────────────────────────────────

function openPicker(tabs: TabInfo[]): void {
  if (!savedCaretRect || !root) return;
  pickerOpen = true;
  pickerExiting = false;
  savedTabs = tabs;
  setShieldActive(true);
  setEscapeCallback(handleCancel);
  setOutsideClickCallback(handleCancel);

  startTextMonitor();
  renderPicker(tabs, savedCaretRect);

  // Belt-and-suspenders focus: after React renders, directly focus the picker
  // container via the shadow DOM. requestAnimationFrame wins any race against
  // page re-focus logic triggered by the \tab input event.
  requestAnimationFrame(() => {
    const container = shadowHostEl?.shadowRoot?.querySelector<HTMLElement>(".tabdrop-picker");
    container?.focus({ preventScroll: true });
  });
}

function closePicker(): void {
  pickerOpen = false;
  pickerExiting = false;
  setShieldActive(false);
  setEscapeCallback(null);
  setOutsideClickCallback(null);
  stopTextMonitor();
  renderEmpty();
}

function closePickerAnimated(): void {
  if (!pickerOpen || pickerExiting) return;
  pickerExiting = true;
  setEscapeCallback(null);
  setOutsideClickCallback(null);
  stopTextMonitor();

  renderPickerExiting();

  // onExitComplete callback will call renderEmpty() after CSS animation
}

function handleConfirm(selectedTabs: TabInfo[]): void {
  closePicker();
  if (selectedTabs.length === 0 || !activeElement) return;
  activeElement.focus();
  removeBackslashTab(activeElement);
  insertTabReferences(activeElement, selectedTabs);
  activeElement = null;
}

function handleCancel(): void {
  closePicker();
  activeElement?.focus();
  activeElement = null;
}

function handleForwardKey(key: string): void {
  // Close picker and insert the forwarded character into the editor.
  // This handles the "\tabs" scenario: picker absorbed the 's' key,
  // so we close and write it into the editor ourselves.
  const el = activeElement;
  closePicker();
  if (!el) return;
  el.focus();
  document.execCommand("insertText", false, key);
  activeElement = null;
}

function handleExitComplete(): void {
  pickerOpen = false;
  pickerExiting = false;
  setShieldActive(false);
  renderEmpty();
}

// ─── Render helpers ───────────────────────────────────────────────────────────

function renderPicker(tabs: TabInfo[], caretRect: DOMRect): void {
  root?.render(
    <TabPicker
      tabs={tabs}
      caretRect={caretRect}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
      onForwardKey={handleForwardKey}
    />
  );
}

function renderPickerExiting(): void {
  if (!savedCaretRect) return;
  root?.render(
    <TabPicker
      tabs={savedTabs}
      caretRect={savedCaretRect}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
      onForwardKey={handleForwardKey}
      exiting
      onExitComplete={handleExitComplete}
    />
  );
}

function renderEmpty(): void {
  root?.render(null);
}

// ─── Mount ───────────────────────────────────────────────────────────────────

function mount(): void {
  if (document.getElementById("tabdrop-shadow-host")) return;

  const shadowHost = document.createElement("div");
  shadowHost.id = "tabdrop-shadow-host";
  shadowHost.style.cssText =
    "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;";
  document.body.appendChild(shadowHost);
  shadowHostEl = shadowHost;

  const shadowRoot = shadowHost.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = CSS;
  shadowRoot.appendChild(style);

  const container = document.createElement("div");
  shadowRoot.appendChild(container);

  root = createRoot(container);

  installBubbleShield(shadowHost);
}

// ─── Init ─────────────────────────────────────────────────────────────────────

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    updateEnabled();
    mount();
  });
} else {
  updateEnabled();
  mount();
}

chrome.storage.onChanged.addListener(
  (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area === "sync" && changes[STORAGE_KEY]) {
      updateEnabled();
    }
  }
);
