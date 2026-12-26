import { AccountDot, useAccountEnded } from "../../account";
import { ProfileAvatar, useProfileStore } from "../../profile";
import { openProfileSettings } from "../../settings";
import { SpaceSwitcher } from "../space-switcher/space-switcher";

export function SidebarFooter() {
  const profile = useProfileStore((state) => state.profile);
  const displayName = profile?.name.trim() || "Profile";
  const accountEnded = useAccountEnded();

  return (
    <footer className="sb-footer">
      <button
        type="button"
        className="sb-footer-profile"
        title={displayName}
        aria-label={`Profile and settings: ${displayName}${accountEnded ? ". Sign in to AbabilX again" : ""}`}
        onClick={openProfileSettings}
      >
        <span className="sb-footer-face">
          <ProfileAvatar
            name={displayName}
            imageId={profile?.avatar_attachment ?? null}
            size={24}
            className="sb-profile-avatar"
          />
          <AccountDot />
        </span>
        <span className="sb-footer-name">{displayName}</span>
      </button>
      <SpaceSwitcher />
    </footer>
  );
}
