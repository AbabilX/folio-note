import { describe, expect, test } from "bun:test";
import { listColumns, type FieldRef } from "../../model/field-ref";
import type { FilterOp } from "../../model/filter-operators";
import { FIELDS } from "../../model/test-fixtures";
import { changeFilterField, changeFilterOp, describeFilter, newFilter } from "./filter-text";

const columns = listColumns(FIELDS);
const text = (field: FieldRef, op: FilterOp, value = "") => describeFilter({ id: 1, field, op, value }, columns);

describe("filters in words", () => {
  test("shows names, not stored values", () => {
    expect(text("status", "is", "doing")).toBe("Status is In progress");
    expect(text("f:3", "is_not", "2")).toBe("Priority is not Low");
    expect(text("f:6", "is", "0")).toBe("Done is unchecked");
    expect(text("title", "contains", "<b>")).toBe("Name contains <b>");
    expect(text("date", "next_7_days")).toBe("Date is in the next 7 days");
    expect(text("f:2", "ge", "5")).toBe("Cost ≥ 5");
  });

  test("a filter without a value yet shows a gap", () => {
    expect(text("title", "contains")).toBe("Name contains …");
    expect(text("f:3", "is", "99")).toBe("Priority is …");
  });

  test("a new filter has its own id and starts in a useful way", () => {
    const first = newFilter([], columns[0]);
    expect(first).toEqual({ id: 1, field: "title", op: "contains", value: "" });
    expect(newFilter([{ ...first, id: 4 }], columns[1])).toMatchObject({ id: 5, field: "status", op: "is", value: "todo" });
    expect(newFilter([], columns.find(({ ref }) => ref === "f:6")!)).toMatchObject({ op: "is", value: "1" });
    expect(newFilter([], columns.find(({ ref }) => ref === "date")!)).toMatchObject({ op: "today", value: "" });
  });

  test("another field starts again, another operator keeps a value that is still needed", () => {
    const filter = { id: 3, field: "title", op: "contains", value: "x" } as const;
    expect(changeFilterField(filter, columns[1])).toMatchObject({ id: 3, field: "status", op: "is", value: "todo" });
    expect(changeFilterOp(filter, "is")).toEqual({ ...filter, op: "is" });
    expect(changeFilterOp(filter, "empty")).toEqual({ ...filter, op: "empty", value: "" });
  });
});
