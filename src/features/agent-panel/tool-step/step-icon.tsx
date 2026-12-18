import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon, CommandLineIcon, Delete02Icon, File01Icon, FileAddIcon, FolderMoveToIcon, FolderTreeIcon, Globe02Icon,
  LeftToRightListBulletIcon, Loading03Icon, PencilEdit02Icon, Search01Icon, TextFontIcon, Tick02Icon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { ToolStatus } from "../model/agent-types";
import type { StepKind } from "../model/step-info";

const KIND_ICONS: Record<StepKind, typeof File01Icon> = {
  read: File01Icon,
  outline: LeftToRightListBulletIcon,
  search: Search01Icon,
  list: FolderTreeIcon,
  create: FileAddIcon,
  edit: PencilEdit02Icon,
  move: FolderMoveToIcon,
  rename: TextFontIcon,
  trash: Delete02Icon,
  command: CommandLineIcon,
  web: Globe02Icon,
  other: Wrench01Icon,
};

export function StepKindIcon({ kind }: { kind: StepKind }) {
  return <HugeiconsIcon className="ap-step-kind" icon={KIND_ICONS[kind]} size={14} strokeWidth={1.7} />;
}

export function StepStatusIcon({ status }: { status: ToolStatus }) {
  if (status === "running" || status === "pending") {
    return <HugeiconsIcon className="ap-step-status ap-step-spin" icon={Loading03Icon} size={13} strokeWidth={2} aria-label="Running" />;
  }
  if (status === "failed") return <HugeiconsIcon className="ap-step-status" icon={Alert02Icon} size={13} strokeWidth={1.8} aria-label="Failed" />;
  if (status === "completed") return <HugeiconsIcon className="ap-step-status" icon={Tick02Icon} size={13} strokeWidth={2} aria-label="Done" />;
  return null;
}
