import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { useState, type KeyboardEvent } from "react";
import { CenterDialog, DialogEmpty } from "../../../components/center-dialog";
import { filterEmojis } from "../../editor/page-title/emoji-search";
import { filterGalleryIcons } from "../model/filter-gallery";
import { DEFAULT_ICON_COLOR, type IconColorName } from "../model/icon-colors";
import { galleryIconValue, parseGalleryIcon, parseImageIcon } from "../model/parse-icon";
import { UploadPane } from "../upload/upload-pane";
import { EmojiGrid } from "./emoji-grid";
import { GalleryGrid } from "./gallery-grid";
import { PickerTabs, type PickerTab } from "./picker-tabs";
import "./icon-picker.css";

function firstTab(value: string): PickerTab {
  if (parseImageIcon(value)) return "upload";
  return parseGalleryIcon(value) ? "icons" : "emoji";
}

interface IconPickerProps {
  value: string;
  onPick: (value: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function IconPicker({ value, onPick, onRemove, onClose }: IconPickerProps) {
  const current = parseGalleryIcon(value);
  const [tab, setTab] = useState<PickerTab>(firstTab(value));
  const [color, setColor] = useState<IconColorName>(current?.color ?? DEFAULT_ICON_COLOR);
  const [query, setQuery] = useState("");
  const emojis = filterEmojis(query);
  const icons = filterGalleryIcons(query);
  const isEmpty = tab === "emoji" ? emojis.length === 0 : tab === "icons" && icons.length === 0;

  const pickIcon = (name: string) => onPick(galleryIconValue(name, color));

  function pickFirst(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing || isEmpty || tab === "upload") return;
    event.preventDefault();
    if (tab === "emoji") onPick(emojis[0]);
    else pickIcon(icons[0].name);
  }

  return (
    <CenterDialog
      open
      onClose={onClose}
      title="Choose an icon"
      width={420}
      searchPlaceholder="Search icons"
      onSearch={setQuery}
      onSearchKeyDown={pickFirst}
      footer={
        <>
          <span className="cd-footer-note">Enter picks the first one</span>
          <button className="cd-button" onClick={onRemove}>
            Remove icon
          </button>
        </>
      }
    >
      <PickerTabs tab={tab} onChange={setTab} />
      {isEmpty ? (
        <DialogEmpty icon={<HugeiconsIcon icon={Search01Icon} size={28} strokeWidth={1.4} />} title="No icon matches" hint="Try another word, like “star” or “home”." />
      ) : tab === "upload" ? (
        <UploadPane onPick={onPick} />
      ) : tab === "emoji" ? (
        <EmojiGrid emojis={emojis} onPick={onPick} />
      ) : (
        <GalleryGrid icons={icons} color={color} onColorChange={setColor} onPick={pickIcon} />
      )}
    </CenterDialog>
  );
}
