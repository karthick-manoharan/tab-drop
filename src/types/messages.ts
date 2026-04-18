import type { Settings } from "./settings";

export interface TabInfo {
  id: number;
  title: string;
  url: string;
  favIconUrl: string | undefined;
}

export interface GetTabsMessage {
  type: "GET_TABS";
}

export interface GetSettingsMessage {
  type: "GET_SETTINGS";
}

export interface SaveSettingsMessage {
  type: "SAVE_SETTINGS";
  settings: Settings;
}

export type AnyMessage =
  | GetTabsMessage
  | GetSettingsMessage
  | SaveSettingsMessage;

export interface GetTabsResponse {
  tabs: TabInfo[];
}

export interface GetSettingsResponse {
  settings: Settings;
}

export interface OkResponse {
  ok: boolean;
  error?: string;
}
