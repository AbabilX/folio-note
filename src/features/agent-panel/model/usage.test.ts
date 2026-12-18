import { describe, expect, test } from "bun:test";
import { usageLabel } from "./usage";

describe("usageLabel", () => {
  test("empty or missing usage gives nothing", () => {
    expect(usageLabel(undefined)).toBe("");
    expect(usageLabel({})).toBe("");
  });

  test("formats input and output tokens compactly", () => {
    expect(usageLabel({ input_tokens: 1200, output_tokens: 340 })).toBe("1.2k in · 340 out");
    expect(usageLabel({ input_tokens: 800, output_tokens: 50 })).toBe("800 in · 50 out");
  });

  test("includes cost when given", () => {
    expect(usageLabel({ input_tokens: 500, output_tokens: 200, cost_usd: 0.0142 })).toBe("500 in · 200 out · $0.014");
    expect(usageLabel({ cost_usd: 0.25 })).toBe("$0.25");
  });

  test("shows context window when token totals are absent", () => {
    expect(usageLabel({ context_used: 45000, context_size: 200000 })).toBe("45k / 200k context");
    expect(usageLabel({ context_used: 12500 })).toBe("12.5k context");
  });

  test("prefers token totals and still shows context size ratio when both exist", () => {
    expect(usageLabel({ input_tokens: 1000, output_tokens: 500, context_used: 50000, context_size: 200000 })).toBe(
      "1k in · 500 out · 50k / 200k context",
    );
  });
});
