import { HugeiconsIcon } from "@hugeicons/react";
import { Note01Icon } from "@hugeicons/core-free-icons";
import { KindIcon } from "../../viewers";
import { kindFromName } from "../../viewers/file-info/file-info";
import type { PaneTab } from "../model/pane-tabs";

export function TabIcon({ tab, emoji }: { tab: PaneTab; emoji: string }) {
  if (tab.kind === "file") return <KindIcon kind={kindFromName(tab.title)} size={14} />;
  if (emoji) return <span className="sv-tab-emoji">{emoji}</span>;
  return <HugeiconsIcon icon={Note01Icon} size={14} strokeWidth={1.6} />;
}
