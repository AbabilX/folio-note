import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { openProblem } from "../../open-shared/model/open-problem";
import { shareProblem } from "./share-problem";
import { blockers, endText, filesText } from "./share-text";

const at = (day: number, hour = 14) => new Date(2027, 0, day, hour, 5).getTime();

test("the end date is told in words", () => {
  expect(endText(at(4), at(1))).toMatch(/^Monday,? 4 January 2027 at 14:05, in 3 days$/);
  expect(endText(at(4, 1), at(3, 23))).toContain("tomorrow");
  expect(endText(at(4), at(4, 9))).toContain("today");
});

test("what is sent is counted", () => {
  expect(filesText(0, 0)).toBe("No files, only text");
  expect(filesText(1, 1024)).toBe("1 file, 1 KB");
  expect(filesText(3, 4.2 * 1024 * 1024)).toBe("3 files, 4.2 MB");
});

test("each file that is too large is named", () => {
  const preview = { files: 201, bytes: 120 * 1024 * 1024, too_large: [{ name: "ছবি.mp4", size: 30 * 1024 * 1024 }, { name: "b.zip", size: 26 * 1024 * 1024 }], too_many: true, too_much: false };
  const told = blockers(preview);
  expect(told).toHaveLength(3);
  expect(told[0]).toContain("“ছবি.mp4” is 30 MB");
  expect(blockers({ ...preview, too_large: [], too_many: false, too_much: true })[0]).toContain("120 MB together");
  expect(blockers({ ...preview, too_large: [], too_many: false })).toEqual([]);
});

/** Every word Rust can answer with, read from its own list. */
function wordsOfRust(): string[] {
  const source = readFileSync("crates/folio-share/src/problem.rs", "utf8");
  const list = source.slice(source.indexOf("pub enum Problem {"), source.indexOf("impl Problem"));
  return [...list.matchAll(/^ {4}([A-Z]\w+),/gm)].map((match) => match[1].replace(/(?!^)[A-Z]/g, "_$&").toLowerCase());
}

test("every problem has its own words, except stopping", () => {
  const onlyWhenOpening = ["bad_link", "not_folio", "newer_format", "damaged"];
  const fallback = shareProblem("something new");
  const words = wordsOfRust();
  expect(words.length).toBeGreaterThan(25);
  for (const word of words.filter((word) => word !== "cancelled")) {
    const told = onlyWhenOpening.includes(word) ? openProblem(word) : shareProblem(word);
    expect(told, word).toBeTruthy();
    expect(told, word).not.toBe(onlyWhenOpening.includes(word) ? openProblem("something new") : fallback);
  }
  expect([shareProblem("cancelled"), openProblem("cancelled")]).toEqual([null, null]);
});

test("a server that is away does not sound like a link that is off", () => {
  expect(shareProblem("try_later")).toContain("still on");
  expect(openProblem("try_later")).not.toContain("turned off");
});

test("a folder has its own limit and words", () => {
  const preview = { files: 201, bytes: 30 * 1024 * 1024, too_large: [], too_many: true, too_much: true };
  const told = blockers(preview, true);
  expect(told[0]).toContain("30 MB together. A shared folder can have 25 MB.");
  expect(told[1]).toContain("This folder has 201 files");
  for (const word of ["page_gone", "files_too_large", "file_unreadable", "too_large", "not_showable", "page_too_large", "page_too_deep", "too_many_files", "invalid_document"]) {
    expect(shareProblem(word, true), word).toContain("folder");
  }
  expect(shareProblem("folder_too_large", true)).toContain("25 MB");
  expect(shareProblem("offline", true)).toBe(shareProblem("offline"));
});
