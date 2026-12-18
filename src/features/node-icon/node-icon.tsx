import { HugeiconsIcon } from "@hugeicons/react";
import type { NodeIconShape } from "./model/parse-icon";

interface NodeIconProps {
  icon: NodeIconShape;
  size?: number;
  strokeWidth?: number;
  emojiClassName?: string;
}

export function NodeIcon({ icon, size = 17, strokeWidth = 1.5, emojiClassName = "sb-row-emoji" }: NodeIconProps) {
  if ("emoji" in icon) return <span className={emojiClassName}>{icon.emoji}</span>;
  return <HugeiconsIcon icon={icon.icon} size={size} strokeWidth={strokeWidth} color={icon.color} />;
}
