import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { getSchema } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { buildExtensions } from "../editor-extensions";

const fixturesFolder = "crates/folio-markdown/fixtures";
const schema = getSchema(buildExtensions(() => {}));
const fixtureFiles = readdirSync(fixturesFolder).filter((name) => name.endsWith(".json"));

function readFixture(file: string) {
  return JSON.parse(readFileSync(`${fixturesFolder}/${file}`, "utf8"));
}

describe("the editor schema keeps every stored document exactly", () => {
  test("there are fixtures to check", () => {
    expect(fixtureFiles.length).toBeGreaterThanOrEqual(23);
  });

  for (const file of fixtureFiles) {
    test(file, () => {
      const stored = readFixture(file);
      const loaded = Node.fromJSON(schema, stored);
      loaded.check();
      expect(loaded.toJSON()).toEqual(stored);
    });
  }
});
