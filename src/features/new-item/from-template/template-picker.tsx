import { HugeiconsIcon } from "@hugeicons/react";
import { File02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "react";
import { CenterDialog, DialogEmpty, DialogList, DialogRow, useListNavigation } from "../../../components/center-dialog";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { NodeIcon } from "../../node-icon";
import { rowIcon } from "../../sidebar/tree-row/row-icon";
import { templateRows, useTemplatesStore, type TemplateRow } from "../../templates";
import { createFromTemplate } from "./create-from-template";
import { useTemplatePickerStore } from "./picker-store";

function Picker({ onClose }: { onClose: () => void }) {
  const templates = useTemplatesStore((state) => state.templates);
  const spaces = useSpacesStore((state) => state.spaces);
  const spaceId = useTreeStore((state) => state.spaceId);
  const [query, setQuery] = useState("");
  const rows = useMemo(() => templateRows(templates, spaces, spaceId, query), [templates, spaces, spaceId, query]);

  useEffect(() => {
    void useTemplatesStore.getState().load();
  }, []);

  function choose(row: TemplateRow) {
    onClose();
    void createFromTemplate(row.node);
  }

  const { active, setActive, resultsRef, handleSearchKeys } = useListNavigation(rows, (row) => choose(row));

  function addStarters() {
    if (spaceId !== null) void useTemplatesStore.getState().addStarters(spaceId);
  }

  return (
    <CenterDialog
      open
      onClose={onClose}
      title="New page from template"
      searchPlaceholder="Search templates"
      onSearch={(value) => {
        setQuery(value);
        setActive(0);
      }}
      onSearchKeyDown={handleSearchKeys}
      footer={
        <>
          <span className="cd-footer-note">Mark any page as a template from its “…” menu.</span>
          <button className="cd-button" onClick={addStarters}>Add starter templates</button>
        </>
      }
    >
      <div className="cd-results" ref={resultsRef}>
        {rows.length === 0 ? (
          <DialogEmpty
            icon={<HugeiconsIcon icon={File02Icon} size={28} strokeWidth={1.4} />}
            title={templates.length === 0 ? "No templates yet" : "No templates match"}
            hint="Starter templates: Meeting notes, Project brief, Weekly review."
          />
        ) : (
          <DialogList>
            {rows.map((row, index) => (
              <DialogRow
                key={row.node.id}
                icon={<NodeIcon icon={rowIcon(row.node, false)} />}
                title={row.node.title || "Untitled"}
                subtitle={row.spaceName}
                selected={index === active}
                onSelect={() => choose(row)}
              />
            ))}
          </DialogList>
        )}
      </div>
    </CenterDialog>
  );
}

export function TemplatePicker() {
  const open = useTemplatePickerStore((state) => state.open);
  const hide = useTemplatePickerStore((state) => state.hide);
  return open ? <Picker onClose={hide} /> : null;
}
