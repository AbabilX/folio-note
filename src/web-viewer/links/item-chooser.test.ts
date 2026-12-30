import { describe, expect, test } from "bun:test";
import { chooseItem, onItemChosen } from "./item-chooser";

describe("item chooser", () => {
  test("tells the folder that is open, and nobody after it is gone", () => {
    const chosen: number[] = [];
    chooseItem(1);
    const stop = onItemChosen((item) => chosen.push(item));
    chooseItem(2);
    stop();
    chooseItem(3);
    expect(chosen).toEqual([2]);
  });
});
