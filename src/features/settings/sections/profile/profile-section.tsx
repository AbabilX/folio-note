import { useEffect, useState } from "react";
import { useToastStore } from "../../../../stores/toast-store";
import { AccountGroup } from "../../../account";
import { AvatarChooser, MAX_NAME_LENGTH, nameProblem, useAvatarPicker, useProfileStore } from "../../../profile";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import "./profile-section.css";
import { LiquidFill } from "../../../../components/liquid-fill";

export function ProfileSection() {
  return (
    <>
      <AccountGroup />
      <YouGroup />
    </>
  );
}

function YouGroup() {
  const profile = useProfileStore((state) => state.profile);
  const [name, setName] = useState(profile?.name ?? "");
  const [saving, setSaving] = useState(false);
  const picker = useAvatarPicker(profile?.avatar_attachment ?? null);
  const problem = nameProblem(name);
  const changed = name.trim() !== (profile?.name ?? "") || picker.imageId !== (profile?.avatar_attachment ?? null);

  useEffect(() => {
    setName(profile?.name ?? "");
    picker.reset(profile?.avatar_attachment ?? null);
  }, [profile]);

  async function save() {
    setSaving(true);
    try {
      await useProfileStore.getState().save(name, picker.imageId);
      useToastStore.getState().show("Profile saved");
    } catch (error) {
      useToastStore.getState().show(String(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Group title="You" note="Your name and picture stay on this computer.">
      <div className="profile-section-face">
        <AvatarChooser name={name} picker={picker} size={64} />
      </div>
      <Row label="Name" description={problem && name.trim() ? problem : "Shown in the sidebar and to your agents."}>
        <input
          className="profile-section-name"
          aria-label="Your name"
          value={name}
          maxLength={MAX_NAME_LENGTH * 2}
          onChange={(event) => setName(event.target.value)}
        />
      </Row>
      <Row label="Save changes">
        <button type="button" className="st-button" disabled={!changed || Boolean(problem) || saving || picker.busy} onClick={() => void save()}>
          {saving && <LiquidFill size="xs" label="Saving profile" />}
          Save
        </button>
      </Row>
    </Group>
  );
}
