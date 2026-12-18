import { HugeiconsIcon } from "@hugeicons/react";
import type { AttachmentKind } from "../../../lib/types";
import { iconForKind } from "./file-info";

export function KindIcon({ kind, size = 16 }: { kind: AttachmentKind; size?: number }) {
  return <HugeiconsIcon icon={iconForKind(kind)} size={size} strokeWidth={1.6} />;
}
