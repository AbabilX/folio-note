import { ProfileAvatar, useProfileStore } from "../../profile";
import { openProfileSettings } from "../../settings";
import { SpaceSwitcher } from "../space-switcher/space-switcher";

export function SidebarFooter() {
  const profile = useProfileStore((state) => state.profile);
  const displayName = profile?.name.trim() || "Profile";

  return (
    <footer className="sb-footer">
      <button
        type="button"
        className="sb-footer-profile"
        title={displayName}
        aria-label={`Profile and settings: ${displayName}`}
        onClick={openProfileSettings}
      >
        <ProfileAvatar
          name={displayName}
          imageId={profile?.avatar_attachment ?? null}
          size={24}
          className="sb-profile-avatar"
        />
        <span className="sb-footer-name">{displayName}</span>
      </button>
      <SpaceSwitcher />
    </footer>
  );
}
