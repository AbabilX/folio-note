import { describe, expect, test } from "bun:test";
import { AGENT_CARD_PADDING } from "../resize/panel-limits";
import { rightSlotWidth } from "./slot-width";

describe("rightSlotWidth", () => {
  test("reserves the card width plus padding while the panel holds its space", () => {
    expect(rightSlotWidth(true, 340)).toBe(340 + AGENT_CARD_PADDING);
  });

  test("gives the space back once the panel has left", () => {
    expect(rightSlotWidth(false, 340)).toBe(0);
  });
});
