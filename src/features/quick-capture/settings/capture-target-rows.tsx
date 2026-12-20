import { useEffect, useRef, useState } from "react";
import { useSpacesStore } from "../../../stores/spaces-store";
import { Row } from "../../settings/rows/row";
import type { QuickCaptureState } from "../capture-api";
import { chooseTargetSpace, needsDefaultSave } from "./capture-target";
import "./capture-target.css";

interface Props {
  state: QuickCaptureState;
  onChange: (spaceId: number | null, pageName: string) => void;
}

export function CaptureTargetRows({ state, onChange }: Props) {
  const spaces = useSpacesStore((store) => store.spaces);
  const activeSpaceId = useSpacesStore((store) => store.activeSpaceId);
  const [draftName, setDraftName] = useState(state.page_name);
  const chosen = chooseTargetSpace(state.space_id, activeSpaceId, spaces);

  const triedDefault = useRef(false);

  useEffect(() => {
    if (triedDefault.current || !needsDefaultSave(state.space_id, activeSpaceId)) return;
    triedDefault.current = true;
    onChange(chosen, state.page_name);
  });

  return (
    <>
      <Row label="Save to space" description="The space that holds the capture page.">
        <select
          className="qc-field"
          aria-label="Quick capture space"
          value={chosen ?? ""}
          onChange={(event) => onChange(Number(event.target.value), state.page_name)}
        >
          {spaces.map((space) => (
            <option key={space.id} value={space.id}>
              {space.icon} {space.name}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Page name" description="Created in that space when it is missing. Leave empty for Inbox.">
        <input
          className="qc-field"
          aria-label="Quick capture page name"
          value={draftName}
          maxLength={100}
          placeholder="Inbox"
          onChange={(event) => setDraftName(event.target.value)}
          onBlur={() => onChange(chosen, draftName)}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        />
      </Row>
    </>
  );
}
