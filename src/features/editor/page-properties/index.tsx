import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { PropertiesChange } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { pageSpaceId } from "./page-space-id";
import type { PopupKind } from "./popup-kind";
import { PropertyChips } from "./property-chips";
import { PropertyEditor } from "./property-editor";
import { PropertyPopup } from "./property-popup";
import { isEmptyProperties } from "./properties-model";
import { usePageProperties } from "./use-page-properties";
import { usePropertyPopup } from "./use-property-popup";
import "./page-properties.css";

const POPUP_LABELS: Record<PopupKind, string> = { add: "Add property", tags: "Tags", status: "Status", date: "Date", link: "Link" };

export function PagePropertiesRow({ pageId, locked }: { pageId: number; locked: boolean }) {
  const { properties, save } = usePageProperties(pageId);
  const spaceId = useTreeStore((state) => pageSpaceId(state, pageId));
  const { popup, open, close, switchTo, fallbackRef } = usePropertyPopup(locked);
  if (!properties) return locked ? null : <div className="page-properties" />;
  const empty = isEmptyProperties(properties);
  if (locked && empty) return null;

  function removeFromRow(change: PropertiesChange) {
    save(change);
    fallbackRef.current?.focus();
  }

  return (
    <div className="page-properties">
      <PropertyChips properties={properties} spaceId={spaceId} locked={locked} onOpen={open} onRemove={removeFromRow} />
      {!locked && (
        <button
          ref={fallbackRef}
          type="button"
          className="prop-add"
          aria-label="Add property"
          title="Add property"
          aria-haspopup="dialog"
          onClick={(event) => open("add", event.currentTarget)}
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.8} />
          {empty && "Add property"}
        </button>
      )}
      {!locked && popup && (
        <PropertyPopup key={popup.kind} anchor={popup.anchor} label={POPUP_LABELS[popup.kind]} onClose={close}>
          <PropertyEditor
            kind={popup.kind}
            properties={properties}
            spaceId={spaceId}
            onSave={save}
            onPickKind={switchTo}
            onDone={() => close(true)}
          />
        </PropertyPopup>
      )}
    </div>
  );
}
