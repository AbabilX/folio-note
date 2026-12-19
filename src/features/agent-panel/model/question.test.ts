import { describe, expect, test } from "bun:test";
import type { PermissionRequest } from "./agent-types";
import { encodeQuestionAnswers, isLegacyAskQuestionError, parseQuestionRequest, summarizeQuestionAnswer } from "./question";

function questionRequest(input: unknown): PermissionRequest {
  return {
    request_id: "q1",
    tool: { id: "q1", title: "AskUserQuestion", kind: "other", status: "pending", input },
    options: [
      { id: "answer", name: "Submit", kind: "allow_once" },
      { id: "reject_once", name: "Skip", kind: "reject_once" },
    ],
  };
}

describe("question helpers", () => {
  const sampleInput = {
    questions: [
      {
        header: "Approach",
        question: "How should I translate your notes?",
        options: [
          { label: "Keep originals", description: "Copy folder first" },
          { label: "Overwrite in place", description: "Replace directly" },
        ],
        multiSelect: false,
      },
    ],
  };

  test("parses valid AskUserQuestion payloads and rejects malformed ones", () => {
    const items = parseQuestionRequest(questionRequest(sampleInput));
    expect(items).toHaveLength(1);
    expect(items?.[0].header).toBe("Approach");
    expect(items?.[0].options).toHaveLength(2);
    expect(parseQuestionRequest(questionRequest({}))).toBeNull();
    expect(parseQuestionRequest(questionRequest({ questions: [{ question: "Q?", options: [] }] }))).toBeNull();
  });

  test("encodes and summarizes answered, skipped, and withdrawn states", () => {
    const items = parseQuestionRequest(questionRequest(sampleInput))!;
    const encoded = encodeQuestionAnswers(
      { "How should I translate your notes?": "Keep originals" },
      { "How should I translate your notes?": { labels: ["Keep originals"] } },
    );
    expect(JSON.parse(encoded)).toEqual({
      answers: { "How should I translate your notes?": "Keep originals" },
      selections: { "How should I translate your notes?": { labels: ["Keep originals"] } },
    });
    expect(summarizeQuestionAnswer(items, encoded)).toEqual({
      status: "answered",
      entries: [{ question: "How should I translate your notes?", header: "Approach", answer: "Keep originals" }],
    });
    expect(summarizeQuestionAnswer(items, "reject_once")).toEqual({ status: "skipped", entries: [] });
    expect(summarizeQuestionAnswer(items, "withdrawn")).toEqual({ status: "withdrawn", entries: [] });
    expect(summarizeQuestionAnswer(items, "")).toBeNull();
  });

  test("detects legacy AskUserQuestion error rows in saved threads", () => {
    expect(
      isLegacyAskQuestionError({
        id: "t1",
        title: "AskUserQuestion",
        kind: "other",
        status: "failed",
        output: "Folio Note cannot show question forms. Ask the user in plain text in your reply instead.",
      }),
    ).toBe(true);
    expect(
      isLegacyAskQuestionError({
        id: "t1b",
        title: "Run ask_question",
        kind: "other",
        status: "failed",
      }),
    ).toBe(true);
    expect(isLegacyAskQuestionError({ id: "t2", title: "Bash", kind: "execute", status: "failed", output: "err" })).toBe(false);
  });
});
