import { getSettings, saveSettings } from "../utils/storage";
import type {
  AnyMessage,
  GetTabsResponse,
  GetSettingsResponse,
  OkResponse,
  TabInfo,
} from "../types/messages";

const BLOCKED_PROTOCOLS = ["chrome:", "chrome-extension:", "edge:", "about:", "data:"];

function isUsableTab(tab: chrome.tabs.Tab): boolean {
  if (!tab.url || !tab.title) return false;
  return !BLOCKED_PROTOCOLS.some((p) => tab.url!.startsWith(p));
}

function toTabInfo(tab: chrome.tabs.Tab): TabInfo {
  return {
    id: tab.id ?? -1,
    title: tab.title ?? tab.url ?? "Untitled",
    url: tab.url ?? "",
    favIconUrl: tab.favIconUrl || undefined,
  };
}

chrome.runtime.onMessage.addListener(
  (
    message: AnyMessage,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: GetTabsResponse | GetSettingsResponse | OkResponse) => void
  ) => {
    if (message.type === "GET_TABS") {
      chrome.tabs.query({}, (tabs) => {
        sendResponse({
          tabs: tabs.filter(isUsableTab).map(toTabInfo),
        });
      });
      return true; // async response
    }

    if (message.type === "GET_SETTINGS") {
      getSettings().then((settings) => {
        sendResponse({ settings });
      });
      return true;
    }

    if (message.type === "SAVE_SETTINGS") {
      saveSettings(message.settings)
        .then(() => sendResponse({ ok: true }))
        .catch((err: unknown) =>
          sendResponse({ ok: false, error: String(err) })
        );
      return true;
    }

    return false;
  }
);
