import type { PageProperties, PropertiesChange } from "../../../lib/types";
import { AddMenu } from "./add-menu";
import { DateEditor } from "./date-editor";
import { LinkEditor } from "./link-editor";
import type { PopupKind, PropertyKind } from "./popup-kind";
import { StatusEditor } from "./status-editor";
import { TagEditor } from "./tag-editor";

interface PropertyEditorProps {
  kind: PopupKind;
  properties: PageProperties;
  spaceId: number | null;
  onSave: (change: PropertiesChange) => void;
  onPickKind: (kind: PropertyKind) => void;
  onDone: () => void;
}

export function PropertyEditor({ kind, properties, spaceId, onSave, onPickKind, onDone }: PropertyEditorProps) {
  if (kind === "add") return <AddMenu onPick={onPickKind} />;
  if (kind === "tags") return <TagEditor tags={properties.tags} spaceId={spaceId} onSave={(tags) => onSave({ tags })} onDone={onDone} />;
  if (kind === "date") return <DateEditor date={properties.date} onSave={(date) => onSave({ date })} onDone={onDone} />;
  if (kind === "link") return <LinkEditor url={properties.url} onSave={(url) => onSave({ url })} onDone={onDone} />;
  return (
    <StatusEditor
      status={properties.status}
      onPick={(status) => {
        onSave({ status });
        onDone();
      }}
    />
  );
}
