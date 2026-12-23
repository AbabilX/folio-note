import { Tag01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { DialogList, DialogRow } from "../../components/center-dialog";
import { tagColor } from "../../lib/tag-color";
import type { TagCount } from "../../lib/types";

interface TagSectionProps {
  tags: TagCount[];
  activeIndex: number;
  onChoose: (tag: TagCount) => void;
}

export function TagSection({ tags, activeIndex, onChoose }: TagSectionProps) {
  if (tags.length === 0) return null;
  return (
    <>
      <div className="cd-section">Tags</div>
      <DialogList>
        {tags.map((item, index) => (
          <DialogRow
            key={item.tag}
            icon={<HugeiconsIcon icon={Tag01Icon} size={16} strokeWidth={1.6} color={tagColor(item.tag)} />}
            title={`#${item.tag}`}
            trailing={<span className="qs-path">{item.count}</span>}
            selected={index === activeIndex}
            onSelect={() => onChoose(item)}
          />
        ))}
      </DialogList>
    </>
  );
}
