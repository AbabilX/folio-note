import { Link01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { DialogList, DialogRow } from "../../components/center-dialog";

interface SharedLinkOfferProps {
  address: string;
  selected?: boolean;
  onOpen: () => void;
}

/** The row a search box shows for a pasted link to a shared note. */
export function SharedLinkOffer({ address, selected, onOpen }: SharedLinkOfferProps) {
  return (
    <DialogList>
      <DialogRow icon={<HugeiconsIcon icon={Link01Icon} size={16} strokeWidth={1.6} />} title="Open shared note" subtitle={address} selected={selected} onSelect={onOpen} />
    </DialogList>
  );
}
