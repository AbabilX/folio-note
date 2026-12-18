import { describe, expect, test } from "bun:test";
import { CODE_LANGUAGES, codeLowlight, languageChoices } from "./code-languages";

function classNames(node: unknown): string[] {
  const element = node as { properties?: { className?: string[] }; children?: unknown[] };
  const own = element.properties?.className ?? [];
  return [...own, ...(element.children ?? []).flatMap(classNames)];
}

describe("codeLowlight", () => {
  test("every language in the picker is registered", () => {
    for (const language of CODE_LANGUAGES) expect(codeLowlight.registered(language.id)).toBe(true);
  });

  test("common short names work too", () => {
    for (const alias of ["js", "ts", "py", "sh", "rs", "html", "yml", "md"]) expect(codeLowlight.registered(alias)).toBe(true);
  });

  test("the list asked for is all there", () => {
    const ids = CODE_LANGUAGES.map((language) => language.id);
    for (const wanted of ["javascript", "typescript", "rust", "python", "go", "dart", "bash", "json", "sql", "html", "css", "markdown", "r"]) {
      expect(ids).toContain(wanted);
    }
  });

  test("colours Rust keywords", () => {
    const tree = codeLowlight.highlight("rust", "fn main() { let x = 1; }");
    expect(classNames(tree)).toContain("hljs-keyword");
  });
});

describe("languageChoices", () => {
  test("a known language needs no extra choice", () => {
    expect(languageChoices("rust")).toEqual(CODE_LANGUAGES);
  });

  test("an unknown language from markdown is kept as its own choice", () => {
    expect(languageChoices("haskell")[0]).toEqual({ id: "haskell", label: "haskell" });
  });

  test("no language needs no extra choice", () => {
    expect(languageChoices(null)).toEqual(CODE_LANGUAGES);
    expect(languageChoices("")).toEqual(CODE_LANGUAGES);
  });
});
