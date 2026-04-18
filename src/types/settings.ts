export interface Settings {
  enabledDomains: string[];
  triggerKeyword: string;
}

export const DEFAULT_DOMAINS: string[] = [
  "claude.ai",
  "chat.openai.com",
  "chatgpt.com",
  "gemini.google.com",
  "perplexity.ai",
  "poe.com",
  "copilot.microsoft.com",
];

export const DEFAULT_TRIGGER_KEYWORD = "tab";

export const DEFAULT_SETTINGS: Settings = {
  enabledDomains: [...DEFAULT_DOMAINS],
  triggerKeyword: DEFAULT_TRIGGER_KEYWORD,
};

export const STORAGE_KEY = "tabdrop:settings";
