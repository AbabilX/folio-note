import type { FieldKind } from "../../../lib/types";

export const FIELD_KINDS: { kind: FieldKind; label: string; icon: string }[] = [
  { kind: "text", label: "Text", icon: "TextIcon" },
  { kind: "number", label: "Number", icon: "HashtagIcon" },
  { kind: "select", label: "Select", icon: "ArrowDown01Icon" },
  { kind: "multi_select", label: "Multi-select", icon: "CheckListIcon" },
  { kind: "date", label: "Date", icon: "Calendar03Icon" },
  { kind: "checkbox", label: "Checkbox", icon: "CheckmarkSquare02Icon" },
  { kind: "url", label: "Link", icon: "Link01Icon" },
];
