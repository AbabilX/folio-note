import { invoke } from "@tauri-apps/api/core";
import type { KeyCheck, OpenRouterModel, OpenRouterStatus } from "./openrouter-view";

export const openRouterApi = {
  status: () => invoke<OpenRouterStatus>("openrouter_status"),
  saveKey: (key: string) => invoke<OpenRouterStatus>("save_openrouter_key", { key }),
  clearKey: () => invoke<OpenRouterStatus>("clear_openrouter_key"),
  setModel: (model: string) => invoke<OpenRouterStatus>("set_openrouter_model", { model }),
  testKey: (key?: string) => invoke<KeyCheck>("test_openrouter_key", { key: key ?? null }),
  models: () => invoke<OpenRouterModel[]>("list_openrouter_models"),
};
