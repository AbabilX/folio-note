import { afterEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { findByType } from "../../lib/testing/element-tree";
import { installAppWindow } from "../../lib/testing/fake-app-window";
import { runHooks } from "../../lib/testing/hook-runner";
import { openTagSearch } from "../../features/editor/page-properties/open-tag-search";
import { PageWindowSwitcher } from "../../features/quick-switcher";

let restore = () => undefined as unknown;
afterEach(() => restore());

describe("PageWindow", () => {
  test("mounts a listener for tag chips", () => {
    const source = readFileSync(new URL("./index.tsx", import.meta.url), "utf8");
    expect(source).toContain("<PageWindowSwitcher />");
  });

  test("a tag chip opens the switcher that opens pages beside", () => {
    restore = installAppWindow({});
    const render = runHooks(PageWindowSwitcher);
    expect(render()).toBeNull();
    openTagSearch("work", 4);
    expect(findByType(render(), "SwitcherDialog")!.props).toMatchObject({ initialQuery: "#work", tagSpaceId: 4, besideOnly: true });
  });
});
