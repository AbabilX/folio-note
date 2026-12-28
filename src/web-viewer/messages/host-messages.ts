const SOURCE = "folio-viewer";

export type ViewerTheme = "light" | "dark";
export type ProblemReason = "newer-format" | "invalid";

export type HostMessage = { type: "show"; note: unknown; theme: ViewerTheme } | { type: "theme"; theme: ViewerTheme };

export type ViewerMessage = { type: "ready"; format: number } | { type: "shown" } | { type: "problem"; reason: ProblemReason };

/** The message of the page around the viewer, or null for anyone and anything else. */
export function readHostMessage(event: Pick<MessageEvent, "data" | "source">, host: Window): HostMessage | null {
  if (event.source !== host || !event.data || typeof event.data !== "object" || event.data.source !== SOURCE) return null;
  const theme: ViewerTheme = event.data.theme === "dark" ? "dark" : "light";
  if (event.data.type === "show") return { type: "show", note: event.data.note, theme };
  return event.data.type === "theme" ? { type: "theme", theme } : null;
}

export function viewerMessage(message: ViewerMessage) {
  return { source: SOURCE, ...message };
}

/** Nothing secret is in these messages, and the sandbox hides who the host is: so any origin. */
export function tellHost(message: ViewerMessage) {
  window.parent.postMessage(viewerMessage(message), "*");
}
