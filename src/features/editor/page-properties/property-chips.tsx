import { Calendar03Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { PageProperties, PropertiesChange } from "../../../lib/types";
import { formatDate } from "./date-value";
import { LinkChip } from "./link-chip";
import { openTagSearch } from "./open-tag-search";
import type { OpenPopup } from "./popup-kind";
import { statusLabel } from "./status-options";
import { tagTint } from "./tag-tint";
import { ValueChip } from "./value-chip";

interface PropertyChipsProps {
  properties: PageProperties;
  spaceId: number | null;
  locked: boolean;
  onOpen: OpenPopup;
  onRemove: (change: PropertiesChange) => void;
}

export function PropertyChips({ properties, spaceId, locked, onOpen, onRemove }: PropertyChipsProps) {
  const { tags, status, date, url } = properties;
  return (
    <>
      {status && (
        <ValueChip label={`Status: ${statusLabel(status)}`} locked={locked} onEdit={(trigger) => onOpen("status", trigger)}>
          <span className={`prop-dot prop-dot-${status}`} />
          {statusLabel(status)}
        </ValueChip>
      )}
      {date && (
        <ValueChip label={`Date: ${formatDate(date)}`} locked={locked} onEdit={(trigger) => onOpen("date", trigger)}>
          <HugeiconsIcon icon={Calendar03Icon} size={13} strokeWidth={1.7} />
          {formatDate(date)}
        </ValueChip>
      )}
      {tags.map((tag) => (
        <span key={tag} className="prop-chip prop-tag" style={tagTint(tag)}>
          <button type="button" className="prop-chip-part" title={`Show pages tagged ${tag}`} onClick={() => openTagSearch(tag, spaceId)}>
            <span className="prop-chip-text">#{tag}</span>
          </button>
          {!locked && (
            <button type="button" className="prop-chip-part" aria-label={`Remove tag ${tag}`} onClick={() => onRemove({ tags: tags.filter((item) => item !== tag) })}>
              <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
            </button>
          )}
        </span>
      ))}
      {url && <LinkChip url={url} locked={locked} onEdit={(trigger) => onOpen("link", trigger)} onRemove={() => onRemove({ url: "" })} />}
    </>
  );
}
