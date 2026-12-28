import { openInNewTab } from "./links/open-in-new-tab";
import { safeLink } from "./links/safe-link";

/**
 * Stands in for "@tauri-apps/api/core" in the viewer build (see
 * vite.viewer.config.ts), so that Folio's own components run without the app.
 */
export async function invoke(command: string, input: Record<string, unknown> = {}): Promise<unknown> {
  if (command === "open_web_link") {
    const address = safeLink(input.link);
    if (address) openInNewTab(address);
    return null;
  }
  // "get_attachment" too: the files of the note are remembered before it is shown.
  throw new Error("Not found");
}

/** A file of a shared note has its web address where the app has a path. */
export const convertFileSrc = (path: string) => path;

export const isTauri = () => false;
