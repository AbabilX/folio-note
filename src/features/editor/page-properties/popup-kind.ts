export type PropertyKind = "tags" | "status" | "date" | "link";

export type PopupKind = PropertyKind | "add";

export type OpenPopup = (kind: PopupKind, trigger: HTMLElement) => void;
