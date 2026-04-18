/**
 * Two-tiered keyboard shield that prevents page handlers from receiving
 * keyboard events while the TabDrop picker is open.
 *
 * Tier 1 (capture on window, registered at document_start):
 *   - Events FROM the picker (shadow DOM): allowed through so React's handlers fire.
 *   - Events FROM the page: blocked (stopPropagation + preventDefault).
 *     Exception: Escape always fires the registered onEscape callback so the picker
 *     can be dismissed even if focus never transferred to the shadow DOM.
 *
 * Tier 2 (bubble on window, registered after mount):
 *   - Events exiting the shadow DOM after React handled them are stopped before
 *     they reach page bubble handlers.
 */

let shieldActive = false;
let shadowHostRef: Element | null = null;

/** Called when Escape is pressed and focus is NOT inside the picker. */
let onEscapeCallback: (() => void) | null = null;

/** Called when a mousedown occurs outside the picker while it is open. */
let onOutsideClickCallback: (() => void) | null = null;

export function setShieldActive(active: boolean): void {
  shieldActive = active;
}

export function setShadowHost(el: Element): void {
  shadowHostRef = el;
}

/** Register a callback that fires whenever Escape is pressed while shield is active
 *  and focus is outside the picker. Cleared automatically on each call by passing null. */
export function setEscapeCallback(cb: (() => void) | null): void {
  onEscapeCallback = cb;
}

export function setOutsideClickCallback(cb: (() => void) | null): void {
  onOutsideClickCallback = cb;
}

function isFromPicker(e: Event): boolean {
  if (!shadowHostRef) return false;
  try {
    return e.composedPath().some((node) => node === shadowHostRef);
  } catch {
    return false;
  }
}

function captureShield(e: KeyboardEvent): void {
  if (!shieldActive) return;
  if (isFromPicker(e)) return; // let React's shadow DOM handlers fire

  // Block page-originated events
  e.stopPropagation();
  e.preventDefault();

  // Escape is special: even when focus is on the page, we must be able to close.
  if (e.key === "Escape") {
    onEscapeCallback?.();
  }
}

function outsideClickShield(e: MouseEvent): void {
  if (!shieldActive) return;
  if (isFromPicker(e)) return;
  onOutsideClickCallback?.();
}

function bubbleShield(e: KeyboardEvent): void {
  if (!shieldActive) return;
  if (!isFromPicker(e)) return;
  // Event exiting shadow DOM — stop page bubble handlers from seeing it
  e.stopImmediatePropagation();
}

export function installKeyboardShield(): void {
  window.addEventListener("keydown", captureShield, { capture: true });
  window.addEventListener("keypress", captureShield, { capture: true });
  window.addEventListener("keyup", captureShield, { capture: true });
  window.addEventListener("mousedown", outsideClickShield, { capture: true });
}

export function installBubbleShield(shadowHost: Element): void {
  setShadowHost(shadowHost);
  window.addEventListener("keydown", bubbleShield);
  window.addEventListener("keypress", bubbleShield);
  window.addEventListener("keyup", bubbleShield);
}
