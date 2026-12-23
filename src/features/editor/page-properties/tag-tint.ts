import type { CSSProperties } from "react";
import { tagColor } from "../../../lib/tag-color";

export function tagTint(tag: string): CSSProperties {
  return { "--tag-color": tagColor(tag) } as CSSProperties;
}
