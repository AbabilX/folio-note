import { ProfileAvatar } from "./profile-avatar";
import type { useAvatarPicker } from "./use-avatar-picker";
import { LiquidFill } from "../../../components/liquid-fill";

interface AvatarChooserProps {
  name: string;
  picker: ReturnType<typeof useAvatarPicker>;
  size: number;
}

export function AvatarChooser({ name, picker, size }: AvatarChooserProps) {
  return (
    <div className="avatar-chooser">
      <button type="button" className="avatar-chooser-face" title="Choose a picture" disabled={picker.busy} onClick={() => void picker.choose()}>
        <ProfileAvatar name={name} imageId={picker.imageId} size={size} />
      </button>
      <div className="avatar-chooser-actions">
        <button type="button" className="avatar-chooser-link" disabled={picker.busy} onClick={() => void picker.choose()}>
          {picker.busy && <LiquidFill size="xs" label="Saving picture" />}
          {picker.imageId ? "Change picture" : "Add a picture"}
        </button>
        {picker.imageId && (
          <button type="button" className="avatar-chooser-link" onClick={picker.remove}>
            Remove
          </button>
        )}
      </div>
      {picker.problem && <p className="avatar-chooser-problem" role="alert">{picker.problem}</p>}
    </div>
  );
}
