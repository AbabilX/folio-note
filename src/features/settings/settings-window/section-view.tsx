import type { ReactNode } from "react";
import { SECTIONS, type SectionId } from "../model/sections";
import { AboutSection } from "../sections/about/about-section";
import { AgentsSection } from "../sections/agents/agents-section";
import { AppearanceSection } from "../sections/appearance/appearance-section";
import { DataSection } from "../sections/data/data-section";
import { EditorSection } from "../sections/editor/editor-section";
import { GeneralSection } from "../sections/general/general-section";
import { PrivacySection } from "../sections/privacy/privacy-section";
import { ProfileSection } from "../sections/profile/profile-section";
import { ShortcutsSection } from "../sections/shortcuts/shortcuts-section";
import { SidebarSection } from "../sections/sidebar/sidebar-section";

const VIEWS: Record<SectionId, () => ReactNode> = {
  general: GeneralSection,
  profile: ProfileSection,
  privacy: PrivacySection,
  appearance: AppearanceSection,
  editor: EditorSection,
  sidebar: SidebarSection,
  agents: AgentsSection,
  data: DataSection,
  shortcuts: ShortcutsSection,
  about: AboutSection,
};

export function SectionView({ id }: { id: SectionId }) {
  const View = VIEWS[id];
  const name = SECTIONS.find((section) => section.id === id)?.name ?? "";

  return (
    <div className="st-content">
      {id !== "about" && <h2 className="st-title">{name}</h2>}
      <View />
    </div>
  );
}
