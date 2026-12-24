import { Note01Icon, LayoutTable01Icon } from "@hugeicons/core-free-icons";
import { useIsDatabase } from "../../database/store/use-is-database";
import { NodeIcon, iconFromValue } from "../../node-icon";
import { KindIcon } from "../../viewers";
import { kindFromName } from "../../viewers/file-info/file-info";
import type { PaneTab } from "../model/pane-tabs";

export function TabIcon({ tab, emoji }: { tab: PaneTab; emoji: string }) {
  const isDatabase = useIsDatabase(tab.kind === "page" ? tab.nodeId : 0);
  if (tab.kind === "file") return <KindIcon kind={kindFromName(tab.title)} size={14} />;
  return <NodeIcon icon={iconFromValue(emoji, isDatabase ? LayoutTable01Icon : Note01Icon)} size={14} strokeWidth={1.6} emojiClassName="sv-tab-emoji" />;
}
