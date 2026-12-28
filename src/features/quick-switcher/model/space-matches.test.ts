import { expect, test } from "bun:test";
import type { Space } from "../../../lib/types";
import { spaceMatches } from "./space-matches";

const spaces: Space[] = ["Personal", "Study", "বাংলা Notes", "Work"].map((name, id) => ({
  id, name, icon: "", position: id, theme: "",
}));

test("recent spaces come first without reviving deleted spaces", () => {
  expect(spaceMatches(spaces, [3, 1, 99], "").map((space) => space.name))
    .toEqual(["Work", "Study", "Personal", "বাংলা Notes"]);
});

test("filters space names with mixed-language text, ignoring case and surrounding spaces", () => {
  expect(spaceMatches(spaces, [], "  বাংলা NOTES ").map((space) => space.name))
    .toEqual(["বাংলা Notes"]);
  expect(spaceMatches(spaces, [], "<script>")).toEqual([]);
});
