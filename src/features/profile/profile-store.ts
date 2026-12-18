import { create } from "zustand";
import { type Profile, profileApi } from "./model/profile-api";

interface ProfileState {
  profile: Profile | null;
  loaded: boolean;
  load: () => Promise<void>;
  save: (name: string, avatarAttachment: string | null) => Promise<void>;
}

export const useProfileStore = create<ProfileState>((set) => ({
  profile: null,
  loaded: false,
  load: async () => set({ profile: await profileApi.get(), loaded: true }),
  save: async (name, avatarAttachment) => set({ profile: await profileApi.save(name.trim(), avatarAttachment), loaded: true }),
}));
