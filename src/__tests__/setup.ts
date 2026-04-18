import { vi } from "vitest";

// Minimal chrome API mock for unit tests
const chromeMock = {
  runtime: {
    sendMessage: vi.fn(),
    lastError: undefined as chrome.runtime.LastError | undefined,
    onMessage: { addListener: vi.fn() },
  },
  storage: {
    sync: {
      get: vi.fn((_key: string, cb: (result: Record<string, unknown>) => void) => cb({})),
      set: vi.fn((_items: object, cb?: () => void) => cb?.()),
    },
    onChanged: { addListener: vi.fn() },
  },
  tabs: {
    query: vi.fn(),
  },
};

vi.stubGlobal("chrome", chromeMock);
