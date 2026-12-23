import type { ComponentType } from "react";
import type { ColumnKind } from "../../model/field-ref";
import { DateEditor } from "./date-editor";
import type { CellEditorProps } from "./editor-props";
import { LinkEditor } from "./link-editor";
import { NumberEditor } from "./number-editor";
import { OptionEditor } from "./option-editor";
import { StatusEditor } from "./status-editor";
import { TagsEditor } from "./tags-editor";
import { TextEditor } from "./text-editor";
import { TitleEditor } from "./title-editor";

export type { CellEditorProps, EditStep } from "./editor-props";

const EDITORS: Partial<Record<ColumnKind, ComponentType<CellEditorProps>>> = {
  title: TitleEditor,
  text: TextEditor,
  number: NumberEditor,
  url: LinkEditor,
  date: DateEditor,
  select: OptionEditor,
  multi_select: OptionEditor,
  status: StatusEditor,
  tags: TagsEditor,
};

export function hasEditor(kind: ColumnKind): boolean {
  return kind in EDITORS;
}

export function CellEditor(props: CellEditorProps) {
  const Editor = EDITORS[props.column.kind];
  return Editor ? <Editor {...props} /> : null;
}
