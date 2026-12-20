import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { BacklinkRow } from "./backlink-row";
import { linkedFromLabel, startsCollapsed } from "./backlinks-model";
import { useBacklinks } from "./use-backlinks";
import "./backlinks.css";

export function BacklinksSection({ pageId }: { pageId: number }) {
  const found = useBacklinks(pageId);
  const [chosenOpen, setChosenOpen] = useState<boolean | null>(null);
  if (!found || found.items.length === 0) return null;

  const open = chosenOpen ?? !startsCollapsed(found.items.length);
  return (
    <section className="backlinks" onMouseDown={(event) => event.stopPropagation()}>
      <button type="button" className="backlinks-head" aria-expanded={open} onClick={() => setChosenOpen(!open)}>
        <HugeiconsIcon className="backlinks-chevron" icon={ArrowRight01Icon} size={14} strokeWidth={1.8} />
        {linkedFromLabel(found.items.length, found.more)}
      </button>
      {open && found.items.map((item) => <BacklinkRow key={item.node.id} item={item} />)}
    </section>
  );
}
