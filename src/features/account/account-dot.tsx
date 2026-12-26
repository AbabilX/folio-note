import { useAccountStore } from "./account-store";
import "./account-dot.css";

export const useAccountEnded = () => useAccountStore((state) => state.status?.state === "ended");

/** A small mark on the sidebar picture: the sign-in was ended elsewhere. */
export function AccountDot() {
  return useAccountEnded() ? <span className="account-dot" aria-hidden="true" /> : null;
}
