import { expect, test } from "bun:test";
import { needsCustomFrame } from "./platform";

test("only the Windows desktop main window gets custom controls", () => {
  expect(needsCustomFrame("Win32", "main")).toBe(true);
  for (const label of ["preview", "page-1", "quick-capture"]) {
    expect(needsCustomFrame("Win32", label)).toBe(false);
  }
  expect(needsCustomFrame("MacIntel", "main")).toBe(false);
  expect(needsCustomFrame("Linux x86_64", "main")).toBe(false);
});

test("the Windows config keeps the window above the taskbar and limits permissions to main", async () => {
  const root = new URL("../../../src-tauri/", import.meta.url);
  const read = (path: string) => Bun.file(new URL(path, root)).json();
  const base = await read("tauri.conf.json");
  const windows = await read("tauri.windows.conf.json");
  const { titleBarStyle, hiddenTitle, trafficLightPosition, ...shared } = base.app.windows[0];
  expect(windows.app.windows).toEqual([{ ...shared, decorations: false, center: true, preventOverflow: true }]);
  const capability = await read("capabilities/windows-frame.json");
  expect(capability.windows).toEqual(["main"]);
  expect(capability.platforms).toEqual(["windows"]);
  expect(capability.permissions).toEqual(["core:window:allow-minimize", "core:window:allow-toggle-maximize", "core:window:allow-close"]);
});

test("everything drawn from the top edge makes room for the frame", async () => {
  const layers = [
    "app/toast/toast.css",
    "app/opening-glance/opening-glance.css",
    "features/viewers/viewers.css",
    "features/viewers/lightbox/lightbox.css",
    "features/settings/settings.css",
    "components/center-dialog/center-dialog.css",
  ];
  for (const layer of layers) {
    const css = await Bun.file(new URL(`../../${layer}`, import.meta.url)).text();
    expect({ layer, makesRoom: css.includes("var(--frame-height, 0px)") }).toEqual({ layer, makesRoom: true });
  }
});

test("the frame has no colour of its own, so the space theme shows through", async () => {
  const css = await Bun.file(new URL("./frame.css", import.meta.url)).text();
  const frame = css.slice(css.indexOf(".windows-frame {"), css.indexOf("}", css.indexOf(".windows-frame {")));
  expect(frame).not.toContain("background");
  expect(css).toContain("--frame-height: 34px");
});

test("every button icon is a drawn shape, never a glyph from a system font", async () => {
  const { FRAME_ICON_PATHS } = await import("./frame-icon");
  expect(Object.keys(FRAME_ICON_PATHS)).toEqual(["minimize", "maximize", "restore", "close"]);
  expect(new Set(Object.values(FRAME_ICON_PATHS)).size).toBe(4);
  const css = await Bun.file(new URL("./frame.css", import.meta.url)).text();
  expect(css).not.toContain("Segoe");
});
