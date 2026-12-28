import { SharedLinkRow } from "../../../open-shared";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { SegmentedRow } from "../../rows/segmented-row";
import { importProgressFraction, importProgressText } from "./import-text";
import { type ImportPlace, useImport } from "./use-import";
import { LiquidFill } from "../../../../components/liquid-fill";

const SOURCES = [
  { kind: "folder", label: "Folder…" },
  { kind: "zip", label: "Zip…" },
  { kind: "markdown", label: "File…" },
] as const;

export function ImportGroup() {
  const importer = useImport();
  const places: { value: ImportPlace; label: string }[] = [{ value: "new", label: "New space" }];
  if (importer.canUseCurrent) places.push({ value: "current", label: "Current space" });

  return (
    <Group title="Import" note="Bring in a Markdown folder, an Obsidian vault, a Notion export (Markdown & CSV zip) or one .md file. Links between pages and the pictures they use come along.">
      <Row label="Import notes" description="Pick what to bring in.">
        <div className="st-button-row">
          {SOURCES.map((source) => (
            <button key={source.kind} type="button" className="st-button" disabled={importer.busy} onClick={() => void importer.pick(source.kind)}>
              {source.label}
            </button>
          ))}
        </div>
      </Row>
      {importer.picked && !importer.busy && (
        <SegmentedRow label="Put it in" value={importer.place} options={places} onChange={importer.setPlace} />
      )}
      {importer.picked && (
        <Row label={`Import “${importer.picked.name}”`} description={importer.busy ? importProgressText(importer.progress) : "A new space is named after it."}>
          <div className="st-button-row">
            <button type="button" className="st-button" disabled={importer.busy} onClick={() => void importer.start()}>
              {importer.busy && <LiquidFill size="xs" label="Importing" value={importProgressFraction(importer.progress)} />}
              {importer.busy ? "Importing…" : "Import"}
            </button>
            <button type="button" className="st-button" disabled={importer.busy} onClick={importer.cancel}>
              Cancel
            </button>
          </div>
        </Row>
      )}
      <SharedLinkRow />
    </Group>
  );
}
