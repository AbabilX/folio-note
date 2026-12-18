import { describe, expect, test } from "bun:test";
import { effortFor } from "./effort";

const prefs = { agent: "claude", models: { claude: "sonnet" }, effort: "high", efforts: { "claude:opus": "low" } };

describe("effortFor", () => {
  test("the active model uses the live effort", () => {
    expect(effortFor(prefs, "claude", "sonnet")).toBe("high");
  });

  test("another model uses its saved effort", () => {
    expect(effortFor(prefs, "claude", "opus")).toBe("low");
  });

  test("a model with nothing saved uses medium", () => {
    expect(effortFor(prefs, "claude", "haiku")).toBe("medium");
  });
});
