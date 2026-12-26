import { invoke } from "@tauri-apps/api/core";

export interface AccountStatus {
  /** False in a build without the server's addresses: there is no sign-in. */
  available: boolean;
  state: "signed_out" | "signed_in" | "ended";
  name: string;
  username: string;
  picture: string | null;
}

export interface SignedOut {
  reached_server: boolean;
}

/** Tokens stay in Rust. Nothing here can read one. */
export const accountApi = {
  status: () => invoke<AccountStatus>("account_status"),
  signIn: () => invoke<AccountStatus>("account_sign_in"),
  openAgain: () => invoke<boolean>("account_open_again"),
  cancel: () => invoke<void>("account_cancel"),
  refresh: () => invoke<AccountStatus>("account_refresh"),
  signOut: () => invoke<SignedOut>("account_sign_out"),
  forget: () => invoke<void>("account_forget"),
};
