import { expect, test } from "bun:test";
import { isPdfWindow } from "./pdf-api";

test("only the hidden window of make_pdf draws for paper", () => {
  expect(isPdfWindow("?pdf=1")).toBe(true);
  for (const search of ["", "?pdf=", "?pdf=2", "?page=1&space=1", "?preview=1"]) expect(isPdfWindow(search)).toBe(false);
});
