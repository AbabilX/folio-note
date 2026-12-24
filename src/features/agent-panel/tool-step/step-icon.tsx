import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon, Clock01Icon, CommandLineIcon, Delete02Icon, File01Icon, FileAddIcon, FolderMoveToIcon, FolderTreeIcon, Globe02Icon,
  LeftToRightListBulletIcon, PencilEdit02Icon, Search01Icon, TextFontIcon, Tick02Icon, Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { ToolStatus } from "../model/agent-types";
import type { StepKind } from "../model/step-info";
import { LiquidFill } from "../../../components/liquid-fill";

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

interface StepStatusIconProps {
  status: ToolStatus;
  waiting?: boolean;
}

export function StepStatusIcon({ status, waiting = false }: StepStatusIconProps) {
  if (waiting) return <HugeiconsIcon className="ap-step-status" icon={Clock01Icon} size={14} strokeWidth={1.8} aria-label="Waiting for your answer" />;
  if (status === "running" || status === "pending") {
    return (
      <span className="ap-step-working">
        <LiquidFill size="xs" label="Running" />
      </span>
    );
  }
  if (status === "failed") return <HugeiconsIcon className="ap-step-status" icon={Alert02Icon} size={13} strokeWidth={1.8} aria-label="Failed" />;
  if (status === "completed") return <HugeiconsIcon className="ap-step-status" icon={Tick02Icon} size={13} strokeWidth={2} aria-label="Done" />;
  return null;
}
