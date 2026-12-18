import { invoke } from "@tauri-apps/api/core";

export interface Profile {
  name: string;
  avatar_attachment: string | null;
  onboarded_at: number;
}

export const profileApi = {
  get: () => invoke<Profile | null>("get_profile"),
  save: (name: string, avatarAttachment: string | null) =>
    invoke<Profile>("save_profile", { name, avatarAttachment }),
};
