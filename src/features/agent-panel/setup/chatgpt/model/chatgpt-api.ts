import { invoke } from "@tauri-apps/api/core";

export interface ChatGptStatus {
  state: "signed_out" | "signed_in" | "ended";
  /** Also there when signed out: the account that was used last. */
  email: string;
  model: string;
  show_welcome: boolean;
}

export interface ChatGptModel {
  id: string;
  name: string;
}

/** Tokens stay in Rust. Nothing here can read one. */
export const chatGptApi = {
  status: () => invoke<ChatGptStatus>("chatgpt_status"),
  signIn: (another: boolean) => invoke<ChatGptStatus>("chatgpt_sign_in", { another }),
  openAgain: () => invoke<boolean>("chatgpt_open_again"),
  cancel: () => invoke<void>("chatgpt_cancel"),
  signOut: () => invoke<{ reached_server: boolean }>("chatgpt_sign_out"),
  welcomeSeen: () => invoke<ChatGptStatus>("chatgpt_welcome_seen"),
  models: () => invoke<ChatGptModel[]>("list_chatgpt_models"),
  setModel: (model: string) => invoke<ChatGptStatus>("set_chatgpt_model", { model }),
};
