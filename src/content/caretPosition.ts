/**
 * Returns the viewport-relative DOMRect of the text cursor.
 * Must be called synchronously during or immediately after an input event —
 * ProseMirror may re-render and move the selection if we yield the microtask queue.
 */
export function getCaretRect(): DOMRect | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;

  const range = sel.getRangeAt(0).cloneRange();
  range.collapse(true); // collapse to caret position

  let rect = range.getBoundingClientRect();

  // ProseMirror sometimes returns a zero-height rect when the cursor is at a
  // node boundary. Fall back to inserting a temporary zero-width span.
  if (rect.width === 0 && rect.height === 0) {
    rect = caretRectViaSpan(range) ?? rect;
  }

  if (rect.width === 0 && rect.height === 0) return null;
  return rect;
}

function caretRectViaSpan(range: Range): DOMRect | null {
  try {
    const span = document.createElement("span");
    span.textContent = "\u200B"; // zero-width space
    range.insertNode(span);
    const rect = span.getBoundingClientRect();
    span.parentNode?.removeChild(span);
    // Restore selection that the insertion may have moved
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      const r = document.createRange();
      r.setStartAfter(span.parentNode ?? span);
      r.collapse(true);
    }
    return rect.height > 0 ? rect : null;
  } catch {
    return null;
  }
}
