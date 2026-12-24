import { describe, expect, test } from "bun:test";
import { registerRunner } from "../../../lib/shortcuts/runners";
import { SHORTCUT_ACTIONS } from "../../../lib/shortcuts/actions";
import type { TreeNode } from "../../../lib/types";
import { SECTIONS } from "../../settings/model/sections";
import { THEMES } from "../../settings/model/theme";
import type { PaletteContext } from "./palette-command";
import { paletteCommands } from "./palette-commands";

const page = { id: 4, kind: "page", title: "Plan", locked: false } as TreeNode;
const context = (change: Partial<PaletteContext> = {}): PaletteContext => ({
  spaceId: 1,
  page,
  lockEnabled: true,
  sideOpen: true,
  findOpen: true,
  ...change,
});

function ids(change: Partial<PaletteContext> = {}) {
  const stops = SHORTCUT_ACTIONS.map((action) => registerRunner(action.id, { current: () => undefined }));
  const found = paletteCommands(context(change)).map((command) => command.id);
  stops.forEach((stop) => stop());
  return found;
}

describe("paletteCommands", () => {
  test("lists every shortcut action but the switcher itself", () => {
    const found = ids();
    const missing = SHORTCUT_ACTIONS.filter((action) => !found.includes(action.id) && action.id !== "quick-switcher");
    expect(missing.map((action) => action.id)).toEqual(["toggle-tasks"]);
    expect(found).not.toContain("quick-switcher");
  });

  test("adds themes, settings sections, tasks, database and page actions", () => {
    const found = ids();
    for (const theme of THEMES) expect(found).toContain(`theme-${theme.id}`);
    for (const section of SECTIONS) expect(found).toContain(`settings-${section.id}`);
    for (const id of ["open-tasks", "new-database", "export-md", "export-docx", "export-pdf", "lock", "history"]) {
      expect(found).toContain(id);
    }
  });

  test("leaves page actions out when no page is open", () => {
    const found = ids({ page: null });
    for (const id of ["export-md", "lock", "history", "duplicate-page", "find-in-page", "inline-ai-edit", "copy-page-link"]) {
      expect(found).not.toContain(id);
    }
    expect(found).toContain("new-page");
  });

  test("leaves out what cannot work now", () => {
    expect(ids({ spaceId: null })).not.toContain("new-page");
    expect(ids({ spaceId: null })).not.toContain("new-database");
    expect(ids({ lockEnabled: false })).not.toContain("lock-now");
    expect(ids({ sideOpen: false })).not.toContain("close-side-tab");
    expect(ids({ findOpen: false })).not.toContain("find-next");
    expect(ids({ page: { ...page, locked: true } })).not.toContain("inline-ai-edit");
  });

  test("an action with no handler in this window is left out", () => {
    expect(paletteCommands(context()).map((command) => command.id)).not.toContain("toggle-sidebar");
  });

  test("a locked page offers to unlock and shortcuts are carried", () => {
    const found = paletteCommands(context({ page: { ...page, locked: true } }));
    expect(found.find((command) => command.id === "lock")!.label).toBe("Unlock page");
    expect(found.find((command) => command.id === "open-tasks")!.shortcut).toBe("toggle-tasks");
  });
});
