import { describe, expect, test } from "bun:test";
import { keepsKeyInPlayer } from "./player-events";

const press = (extra: Partial<KeyboardEvent> = {}) => ({ key: " ", metaKey: false, ctrlKey: false, ...extra }) as KeyboardEvent;

describe("keys pressed on a player", () => {
  test("plain keys stay with the player", () => {
    expect(keepsKeyInPlayer(press())).toBe(true);
  });

  test("app shortcuts and Tab still travel on", () => {
    expect(keepsKeyInPlayer(press({ key: "s", metaKey: true }))).toBe(false);
    expect(keepsKeyInPlayer(press({ key: "k", ctrlKey: true }))).toBe(false);
    expect(keepsKeyInPlayer(press({ key: "Tab" }))).toBe(false);
    expect(keepsKeyInPlayer(press({ key: "Escape" }))).toBe(false);
  });
});
