import { GALLERY_ICONS, type GalleryIcon } from "./icon-gallery";

export function filterGalleryIcons(query: string): GalleryIcon[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return GALLERY_ICONS;
  return GALLERY_ICONS.filter((entry) => `${entry.name} ${entry.words}`.toLowerCase().includes(wanted));
}
