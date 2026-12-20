import { describe, expect, test } from "bun:test";
import { readQuestionInput } from "./question";

const questions = [{ question: "Which one?", header: "Pick", options: [{ label: "A", description: "a" }, { label: "B", description: "b" }], multiSelect: false }];

describe("reading AskUserQuestion input", () => {
  test("keeps a valid form as it is", () => {
    expect(readQuestionInput({ questions })).toEqual({ questions });
  });

  test("accepts questions sent as a JSON string", () => {
    expect(readQuestionInput({ questions: JSON.stringify(questions) })).toEqual({ questions });
  });

  test("refuses an empty or broken form", () => {
    expect(readQuestionInput({ questions: [] })).toBeNull();
    expect(readQuestionInput({ questions: "not json" })).toBeNull();
    expect(readQuestionInput({})).toBeNull();
  });
});
