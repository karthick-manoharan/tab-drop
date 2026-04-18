import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { installTriggerDetector } from "../content/triggerDetector";

function makeInputEvent(target: HTMLElement, isComposing = false): InputEvent {
  return new InputEvent("input", { bubbles: true, composed: true, isComposing });
}

describe("installTriggerDetector", () => {
  let cleanup: () => void;

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup?.();
    document.body.innerHTML = "";
  });

  it("fires callback when \\tab is typed in a textarea", () => {
    const onTrigger = vi.fn();
    cleanup = installTriggerDetector(onTrigger);

    const ta = document.createElement("textarea");
    ta.value = "Hello \\tab";
    document.body.appendChild(ta);

    ta.dispatchEvent(makeInputEvent(ta));
    expect(onTrigger).toHaveBeenCalledWith(ta);
  });

  it("does not fire for partial trigger", () => {
    const onTrigger = vi.fn();
    cleanup = installTriggerDetector(onTrigger);

    const ta = document.createElement("textarea");
    ta.value = "Hello \\ta";
    document.body.appendChild(ta);

    ta.dispatchEvent(makeInputEvent(ta));
    expect(onTrigger).not.toHaveBeenCalled();
  });

  it("does not fire during IME composition", () => {
    const onTrigger = vi.fn();
    cleanup = installTriggerDetector(onTrigger);

    const ta = document.createElement("textarea");
    ta.value = "\\tab";
    document.body.appendChild(ta);

    ta.dispatchEvent(makeInputEvent(ta, true));
    expect(onTrigger).not.toHaveBeenCalled();
  });

  it("fires on contenteditable with \\tab at end", () => {
    const onTrigger = vi.fn();
    cleanup = installTriggerDetector(onTrigger);

    const div = document.createElement("div");
    div.contentEditable = "true";
    div.textContent = "Type \\tab";
    document.body.appendChild(div);

    div.dispatchEvent(makeInputEvent(div));
    expect(onTrigger).toHaveBeenCalledWith(div);
  });

  it("cleanup removes the listener", () => {
    const onTrigger = vi.fn();
    cleanup = installTriggerDetector(onTrigger);
    cleanup(); // remove immediately

    const ta = document.createElement("textarea");
    ta.value = "\\tab";
    document.body.appendChild(ta);
    ta.dispatchEvent(makeInputEvent(ta));

    expect(onTrigger).not.toHaveBeenCalled();
  });
});
