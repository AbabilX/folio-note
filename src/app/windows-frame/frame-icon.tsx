/** Thin 10 x 10 outlines in the style of the Windows 11 title bar. */
export const FRAME_ICON_PATHS = {
  minimize: "M0 5.5h10",
  maximize: "M.5.5h9v9h-9z",
  restore: "M.5 2.5h7v7h-7zM2.5 2.5v-2h7v7h-2",
  close: "M.5.5l9 9M9.5.5l-9 9",
};

export type FrameIconName = keyof typeof FRAME_ICON_PATHS;

export function FrameIcon({ name }: { name: FrameIconName }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true">
      <path d={FRAME_ICON_PATHS[name]} />
    </svg>
  );
}
