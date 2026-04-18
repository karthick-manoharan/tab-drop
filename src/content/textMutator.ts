/**
 * Removes the "\tab" trigger text and inserts selected tab references.
 *
 * Uses document.execCommand("insertText" / "delete") which dispatches native
 * InputEvents understood by ProseMirror, TipTap, and other editor frameworks —
 * the same mechanism used by Grammarly and similar content-injection extensions.
 */
import type { TabInfo } from "../types/messages";

const TRIGGER_LENGTH = 4; // \tab = backslash + t + a + b

/**
 * Selects and deletes the "\tab" trigger text preceding the current cursor.
 */
export function removeBackslashTab(el: HTMLElement): void {
  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
    removeFromInput(el as HTMLInputElement | HTMLTextAreaElement);
    return;
  }
  removeFromContentEditable();
}

function removeFromInput(el: HTMLInputElement | HTMLTextAreaElement): void {
  const end = el.selectionEnd ?? el.value.length;
  const start = Math.max(0, end - TRIGGER_LENGTH);
  el.setSelectionRange(start, end);
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  document.execCommand("delete");
}

function removeFromContentEditable(): void {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;

  const range = sel.getRangeAt(0).cloneRange();
  const container = range.startContainer;
  const offset = range.startOffset;

  // Move start back by TRIGGER_LENGTH characters within the same text node
  const newStart = Math.max(0, offset - TRIGGER_LENGTH);
  try {
    range.setStart(container, newStart);
  } catch {
    return;
  }

  sel.removeAllRanges();
  sel.addRange(range);
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  document.execCommand("delete");
}

/**
 * Inserts selected tabs as markdown links at the current cursor position.
 * For a single tab: `[Title](URL)`
 * For multiple tabs: one link per line
 */
export function insertTabReferences(
  el: HTMLElement,
  tabs: TabInfo[]
): void {
  if (tabs.length === 0) return;

  const text = tabs
    .map((t) => {
      const title = t.title.replace(/[\[\]]/g, ""); // strip brackets from title
      return `[${title}](${t.url})`;
    })
    .join("\n");

  el.focus();

  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    document.execCommand("insertText", false, text);
    return;
  }

  // Re-query selection at insertion time (ChatGPT may have re-rendered)
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) {
    // Last resort: place cursor at end and insert
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel?.removeAllRanges();
    sel?.addRange(range);
  }

  // eslint-disable-next-line @typescript-eslint/no-deprecated
  document.execCommand("insertText", false, text);
}
