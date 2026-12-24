import { describe, expect, test } from "bun:test";
import { databaseHref, databaseLinkOf } from "./database-href";

describe("database links", () => {
  test("a link keeps the database and the view", () => {
    expect(databaseHref(5)).toBe("folio://database/5");
    expect(databaseHref(5, 9)).toBe("folio://database/5?view=9");
    expect(databaseLinkOf("folio://database/5")).toEqual({ databaseId: 5, viewId: null });
    expect(databaseLinkOf("folio://database/5?view=9")).toEqual({ databaseId: 5, viewId: 9 });
  });

  test("a damaged view falls back to the first one", () => {
    for (const query of ["view=", "view=abc", "view=-1", "view=1.5", "view=0", "other=3", "view=99999999999999999999"]) {
      expect(databaseLinkOf(`folio://database/5?${query}`)).toEqual({ databaseId: 5, viewId: null });
    }
  });

  test("anything else is not a database link", () => {
    for (const href of ["", "folio://page/5", "folio://database/", "folio://database/0", "folio://database/5/6", "folio://database/99999999999999999999", "https://a.com/folio://database/5", "javascript:folio://database/5"]) {
      expect(databaseLinkOf(href)).toBeNull();
    }
  });
});
