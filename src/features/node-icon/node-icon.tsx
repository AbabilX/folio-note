import { HugeiconsIcon } from "@hugeicons/react";
import { ImageIcon } from "./image-icon";
import type { NodeIconShape } from "./model/parse-icon";

interface NodeIconProps {
  icon: NodeIconShape;
  size?: number;
  strokeWidth?: number;
  emojiClassName?: string;
}

export function NodeIcon({ icon, size = 17, strokeWidth = 1.5, emojiClassName = "sb-row-emoji" }: NodeIconProps) {
  if ("emoji" in icon) return <span className={emojiClassName}>{icon.emoji}</span>;
  if ("imageId" in icon) return <ImageIcon imageId={icon.imageId} fallback={icon.fallback} size={size} strokeWidth={strokeWidth} />;
  return <HugeiconsIcon icon={icon.icon} size={size} strokeWidth={strokeWidth} color={icon.color} />;
}
