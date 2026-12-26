import { describe, expect, test } from "bun:test";
import { SECTIONS, filterSections } from "./sections";

describe("filterSections", () => {
  test("empty search shows every section", () => {
    expect(filterSections(SECTIONS, "")).toEqual(SECTIONS);
    expect(filterSections(SECTIONS, "   ")).toEqual(SECTIONS);
  });

  test("matches the name, any case", () => {
    expect(filterSections(SECTIONS, "APPEAR").map((section) => section.id)).toEqual(["appearance"]);
  });

  test("matches words inside a section", () => {
    expect(filterSections(SECTIONS, "dark").map((section) => section.id)).toContain("appearance");
    expect(filterSections(SECTIONS, "login").map((section) => section.id)).toContain("general");
    expect(filterSections(SECTIONS, "tray").map((section) => section.id)).toContain("general");
    expect(filterSections(SECTIONS, "claude").map((section) => section.id)).toContain("agents");
  });

  test("finds the profile and privacy sections", () => {
    expect(filterSections(SECTIONS, "avatar").map((section) => section.id)).toContain("profile");
    expect(filterSections(SECTIONS, "ababilx").map((section) => section.id)).toEqual(["profile"]);
    expect(filterSections(SECTIONS, "sign in").map((section) => section.id)).toContain("profile");
    expect(filterSections(SECTIONS, "pin").map((section) => section.id)).toContain("privacy");
  });

  test("no match gives nothing", () => {
    expect(filterSections(SECTIONS, "zzzz")).toEqual([]);
  });
});
