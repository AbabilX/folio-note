import { ArrowDown01Icon, ArrowRight01Icon, ArrowUp01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { formatMatchCount } from "./find-matches";
import { ReplaceRow } from "./replace-row";
import type { FindBarControls } from "./use-find-bar";

interface FindBarPanelProps {
  editor: Editor;
  controls: FindBarControls;
}

export function FindBarPanel({ editor, controls }: FindBarPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { counts, showReplace } = controls;
  const previousKeys = useShortcutLabel("find-previous");
  const nextKeys = useShortcutLabel("find-next");

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [controls.focusRequest]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    controls.step(event.shiftKey ? -1 : 1);
  }

  function onBarKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    controls.close();
  }

  return (
    <div className="find-bar" role="search" onKeyDown={onBarKeyDown}>
      <div className="find-row">
        <button
          type="button"
          className={`find-icon-button${showReplace ? " is-open" : ""}`}
          title="Replace"
          aria-expanded={showReplace}
          onClick={() => controls.setShowReplace(!showReplace)}
        >
          <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
        </button>
        <input
          ref={inputRef}
          className="find-input"
          placeholder="Find in page"
          spellCheck={false}
          value={controls.query}
          onChange={(event) => controls.changeQuery(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <span className={`find-count${controls.query && counts.total === 0 ? " is-empty" : ""}`}>
          {formatMatchCount(counts.current, counts.total)}
        </span>
        <button
          type="button"
          className={`find-case${controls.caseSensitive ? " is-on" : ""}`}
          title="Match case"
          aria-pressed={controls.caseSensitive}
          onClick={controls.toggleCase}
        >
          Aa
        </button>
        <button type="button" className="find-icon-button" title={previousKeys ? `Previous match (${previousKeys})` : "Previous match"} onClick={() => controls.step(-1)}>
          <HugeiconsIcon icon={ArrowUp01Icon} size={15} />
        </button>
        <button type="button" className="find-icon-button" title={nextKeys ? `Next match (${nextKeys})` : "Next match"} onClick={() => controls.step(1)}>
          <HugeiconsIcon icon={ArrowDown01Icon} size={15} />
        </button>
        <button type="button" className="find-icon-button" title="Close (Esc)" onClick={controls.close}>
          <HugeiconsIcon icon={Cancel01Icon} size={15} />
        </button>
      </div>
      {showReplace && <ReplaceRow editor={editor} total={counts.total} editable={counts.editable} />}
    </div>
  );
}
