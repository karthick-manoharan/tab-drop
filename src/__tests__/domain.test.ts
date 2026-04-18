import { describe, it, expect } from "vitest";
import { getHostname, isDomainEnabled, normalizeDomain } from "../utils/domain";

describe("getHostname", () => {
  it("returns hostname from valid URL", () => {
    expect(getHostname("https://claude.ai/chat")).toBe("claude.ai");
  });

  it("returns empty string for invalid URL", () => {
    expect(getHostname("not a url")).toBe("");
  });
});

describe("isDomainEnabled", () => {
  const domains = ["claude.ai", "chat.openai.com"];

  it("matches exact domain", () => {
    expect(isDomainEnabled("claude.ai", domains)).toBe(true);
  });

  it("matches subdomain", () => {
    expect(isDomainEnabled("www.claude.ai", domains)).toBe(true);
  });

  it("does not match unrelated domain", () => {
    expect(isDomainEnabled("google.com", domains)).toBe(false);
  });

  it("does not match partial domain", () => {
    expect(isDomainEnabled("notclaude.ai", domains)).toBe(false);
  });
});

describe("normalizeDomain", () => {
  it("strips https://", () => {
    expect(normalizeDomain("https://example.com")).toBe("example.com");
  });

  it("strips www.", () => {
    expect(normalizeDomain("www.example.com")).toBe("example.com");
  });

  it("strips path", () => {
    expect(normalizeDomain("example.com/foo/bar")).toBe("example.com");
  });

  it("lowercases", () => {
    expect(normalizeDomain("EXAMPLE.COM")).toBe("example.com");
  });

  it("trims whitespace", () => {
    expect(normalizeDomain("  example.com  ")).toBe("example.com");
  });
});
