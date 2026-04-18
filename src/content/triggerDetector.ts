/**
 * Detects when the user types the literal sequence "\tab" (backslash + t + a + b)
 * in a focused textarea or contenteditable element (including ProseMirror editors
 * used by Claude and ChatGPT).
 *
 * Uses the `input` event (capture phase) because it fires AFTER the editor framework
 * has committed the character to the DOM — making textContent reliable to read.
 */

let triggerKeyword = "tab";

export function setTriggerKeyword(kw: string): void {
  triggerKeyword = kw || "tab";
}

export function getFullTrigger(): string {
  return "\\" + triggerKeyword;
}

/**
 * Returns the text of the innermost block-level ancestor of document.activeElement,
 * scoping the check to the current paragraph rather than the full editor history.
 */
function getActiveBlockText(el: HTMLElement): string {
  const active = document.activeElement as HTMLElement | null;
  if (!active || !el.contains(active)) return el.textContent ?? "";

  let node: HTMLElement | null = active;
  while (node && node !== el) {
    const style = window.getComputedStyle(node);
    const display = style.display;
    if (display === "block" || display === "flex" || display === "grid") {
      return node.textContent ?? "";
    }
    node = node.parentElement;
  }
  return el.textContent ?? "";
}

export function getElementText(target: HTMLElement): string {
  return target.tagName === "TEXTAREA" || target.tagName === "INPUT"
    ? (target as HTMLInputElement | HTMLTextAreaElement).value
    : getActiveBlockText(target);
}

export function installTriggerDetector(
  onTrigger: (el: HTMLElement) => void
): () => void {
  function handleInput(e: Event): void {
    // Skip IME composition events
    if ((e as InputEvent).isComposing) return;

    const target = e.target as HTMLElement | null;
    if (!target) return;

    const ceAttr = target.getAttribute?.("contenteditable") ?? "";
    const isEditable =
      ceAttr === "true" ||
      ceAttr === "" ||
      target.isContentEditable ||
      target.tagName === "TEXTAREA" ||
      (target.tagName === "INPUT" &&
        (target as HTMLInputElement).type === "text");

    if (!isEditable) return;

    const text = getElementText(target);

    if (text.endsWith(getFullTrigger())) {
      onTrigger(target);
    }
  }

  document.addEventListener("input", handleInput, true);
  return () => document.removeEventListener("input", handleInput, true);
}
