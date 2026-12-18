import { describe, expect, test } from "bun:test";
import { installCommandFor, manualCheckError, progressLabel } from "./update-text";

describe("update text", () => {
  test("mac gets the curl command, windows the PowerShell one", () => {
    expect(installCommandFor("darwin-aarch64")).toBe("curl -fsSL https://assetsbox.ababilx.com/folio-note/install.sh | bash");
    expect(installCommandFor("darwin-x86_64")).toContain("install.sh");
    expect(installCommandFor("windows-x86_64")).toBe("irm https://assetsbox.ababilx.com/folio-note/install.ps1 | iex");
    expect(installCommandFor(null)).toBeNull();
  });

  test("progress shows a percent when the size is known", () => {
    expect(progressLabel(50, 200)).toBe("25%");
    expect(progressLabel(300, 200)).toBe("100%");
  });

  test("progress shows megabytes when the size is unknown", () => {
    expect(progressLabel(5_400_000, 0)).toBe("5.4 MB");
    expect(progressLabel(0, 0)).toBe("0.0 MB");
  });

  test("manual check errors explain the network", () => {
    expect(manualCheckError("could not reach the update server")).toBe(
      "Could not reach the update server. Check your internet connection and try again.",
    );
    expect(manualCheckError("the update manifest is not valid")).toBe("Update check failed: the update manifest is not valid");
  });
});
