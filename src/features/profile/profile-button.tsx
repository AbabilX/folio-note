import { ProfileAvatar } from "./avatar/profile-avatar";
import { useProfileStore } from "./profile-store";

export function ProfileButton({ className, onOpen }: { className: string; onOpen: () => void }) {
  const profile = useProfileStore((state) => state.profile);
  if (!profile) return null;

  return (
    <button className={className} title={profile.name} aria-label={`Profile: ${profile.name}`} onClick={onOpen}>
      <ProfileAvatar name={profile.name} imageId={profile.avatar_attachment} size={20} className="sb-profile-avatar" />
    </button>
  );
}
