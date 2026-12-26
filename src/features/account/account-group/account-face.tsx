import { ProfileAvatar } from "../../profile";
import type { AccountStatus } from "../model/account-api";

const SIZE = 40;

/** The account's picture, or the first letter of its name. */
export function AccountFace({ status }: { status: AccountStatus }) {
  const className = status.state === "ended" ? "account-face-ended" : "";
  if (!status.picture) return <ProfileAvatar name={status.name || "A"} imageId={null} size={SIZE} className={className} />;
  return <img className={`profile-avatar ${className}`} width={SIZE} height={SIZE} src={status.picture} alt="" draggable={false} />;
}
