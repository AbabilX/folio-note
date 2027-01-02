import { describe, expect, test } from "bun:test";
import { docxParts } from "./docx-test-helpers";

const genui = (widget: unknown) => ({
  type: "codeBlock",
  attrs: { language: "genui" },
  content: [{ type: "text", text: typeof widget === "string" ? widget : JSON.stringify(widget) }],
});
const bodyOf = async (widget: unknown) => (await docxParts([genui(widget)])).body;

describe("docx GenUI blocks", () => {
  test("a chart becomes its title and a table of its numbers", async () => {
    const body = await bodyOf({ version: 1, type: "bars", title: "কাজ done", items: [{ label: "Mon", value: 0 }, { label: "Tue", value: 7 }] });
    expect(body).toContain("কাজ done");
    expect(body.match(/<w:tr>|<w:tr /g)).toHaveLength(2);
    expect(body).toContain(">0<");
    expect(body).not.toContain("&quot;version");
  });

  test("a comparison names both columns", async () => {
    const body = await bodyOf({ version: 1, type: "comparison", title: "Weeks", items: [{ label: "Mon", value: 9, previous: 5 }] });
    expect(body.indexOf(">Previous<")).toBeLessThan(body.indexOf(">Now<"));
    expect(body.indexOf(">5<")).toBeLessThan(body.indexOf(">9<"));
  });

  test("a dashboard keeps every panel, all rows and open answers", async () => {
    const rows = Array.from({ length: 40 }, (_, index) => [`row ${index}`, index]);
    const body = await bodyOf({
      version: 1, type: "dashboard", title: "Review", widgets: [
        { version: 1, type: "table", title: "Log", columns: ["Name", "Count"], rows },
        { version: 1, type: "details", title: "Notes", items: [{ label: "Why", value: "first\nsecond" }] },
      ],
    });
    for (const wanted of ["Review", "Log", ">Name<", "row 39", "Notes", "Why", "first", "second"]) expect(body).toContain(wanted);
  });

  test("a table without rows still exports", async () => {
    expect(await bodyOf({ version: 1, type: "table", title: "Empty", columns: ["A"], rows: [] })).toContain(">A<");
  });

  test("a broken block stays visible as code", async () => {
    expect(await bodyOf("{oops")).toContain("{oops");
  });
});
