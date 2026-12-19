import { describe, expect, test } from "bun:test";
import { makeNode } from "../tree/test-nodes";
import { firstPageInside, formatRelativeAge, projectItemsOf, subtreeUpdatedMap } from "./project-helpers";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatRelativeAge", () => {
  const now = 1_800_000_000_000;

  test("handles zero, future clock skew, and compact units", () => {
    expect(formatRelativeAge(0, now)).toBe("");
    expect(formatRelativeAge(now + 5_000, now)).toBe("now");
    expect(formatRelativeAge(now - 20_000, now)).toBe("now");
    expect(formatRelativeAge(now - 12 * MINUTE, now)).toBe("12m");
    expect(formatRelativeAge(now - 5 * HOUR, now)).toBe("5h");
    expect(formatRelativeAge(now - 3 * DAY, now)).toBe("3d");
    expect(formatRelativeAge(now - 17 * DAY, now)).toBe("17d");
    expect(formatRelativeAge(now - 65 * DAY, now)).toBe("2mo");
    expect(formatRelativeAge(now - 400 * DAY, now)).toBe("1y");
  });
});

describe("subtreeUpdatedMap", () => {
  test("rolls up the latest descendant updated_at to parent folders", () => {
    const nodes = [
      makeNode(1, null, 0, { kind: "folder", title: "Billing", updated_at: 100 }),
      makeNode(2, 1, 0, { kind: "folder", title: "Invoices", updated_at: 200 }),
      makeNode(3, 2, 0, { kind: "page", title: "Stripe webhook", updated_at: 900 }),
      makeNode(4, 1, 1, { kind: "page", title: "Notes", updated_at: 400 }),
    ];

    const map = subtreeUpdatedMap(nodes);
    expect(map.get(1)).toBe(900);
    expect(map.get(2)).toBe(900);
    expect(map.get(3)).toBe(900);
    expect(map.get(4)).toBe(400);
  });
});

describe("projectItemsOf", () => {
  const now = 1_800_000_000_000;

  test("returns active flagged folders and pages sorted by addedAt with rolled-up ages", () => {
    const nodes = [
      makeNode(1, null, 0, { kind: "folder", title: "Billing revamp", updated_at: now - 10 * DAY }),
      makeNode(2, 1, 0, { kind: "page", title: "Spec", updated_at: now - 3 * DAY }),
      makeNode(3, null, 1, { kind: "page", title: "Onboarding", updated_at: now - 6 * DAY }),
      makeNode(4, null, 2, { kind: "page", title: "Deleted project", updated_at: now - DAY, trashed_at: now }),
    ];

    const items = projectItemsOf(
      nodes,
      {
        3: { color: "emerald", addedAt: 200 },
        1: { color: "violet", addedAt: 100 },
        4: { color: "rose", addedAt: 50 },
        999: { color: "sky", addedAt: 10 },
      },
      now,
    );

    expect(items.map((item) => [item.node.id, item.color, item.ageLabel])).toEqual([
      [1, "violet", "3d"],
      [3, "emerald", "6d"],
    ]);
  });
});

describe("firstPageInside", () => {
  test("returns the first nested page in breadth-first tree order", () => {
    const nodes = [
      makeNode(1, null, 0, { kind: "folder", title: "Project" }),
      makeNode(2, 1, 0, { kind: "folder", title: "Sub" }),
      makeNode(3, 2, 0, { kind: "page", title: "Deep page" }),
      makeNode(4, 1, 1, { kind: "page", title: "Direct page" }),
    ];

    expect(firstPageInside(nodes, 1)?.id).toBe(4);
    expect(firstPageInside(nodes, 2)?.id).toBe(3);
  });
});
