import type { PageProperties, PropertiesChange } from "../../../lib/types";
import { makeField, makeOption, makeRow } from "../model/test-fixtures";
import type { StoreDeps } from "./store-deps";

export function createFakeDatabase() {
  const server = {
    node: makeRow(1, "Trips").node,
    fields: [makeField(1, "text", "Note"), makeField(2, "multi_select", "Labels", [makeOption(1, "Red")])],
    views: [{ id: 5, database_id: 1, name: "Table", kind: "table" as const, config: "{}", position: 0 }],
    rows: [makeRow(10, "One", { values: { 1: "old" } }), makeRow(11, "Two", { tags: ["a"] })],
  };
  const log: string[] = [];
  const errors: string[] = [];
  const gates: (() => void)[] = [];
  const control = { hold: false, fail: "" };

  async function call<T>(name: string, apply: () => T): Promise<T> {
    log.push(name);
    if (control.hold) await new Promise<void>((open) => gates.push(open));
    if (control.fail === name.split(" ")[0]) throw "This page is locked in Folio Note";
    return apply();
  }

  const row = (id: number) => server.rows.find((item) => item.node.id === id)!;
  const properties = (id: number): PageProperties => {
    const { tags, status, date, url } = row(id);
    return { tags, status, date, url };
  };
  const nothing = () => undefined;

  const deps: StoreDeps = {
    saveDelay: 20,
    onError: (error) => errors.push(String(error)),
    databases: {
      get: async () => structuredClone(server),
      setValue: (id, field, value) =>
        call(`value ${id} ${field} ${value}`, () => {
          if (value === null) delete row(id).values[field];
          else row(id).values[field] = value;
        }),
      addField: (databaseId, name, kind) => call("addField", () => (server.fields.push(makeField(3, kind, name)), { ...makeField(3, kind, name), database_id: databaseId })),
      updateField: (id, name, options) => call("updateField", () => Object.assign(server.fields.find((field) => field.id === id)!, { name, options })),
      moveField: () => call("moveField", nothing),
      deleteField: (id) => call("deleteField", () => void (server.fields = server.fields.filter((field) => field.id !== id))),
      addView: (databaseId, kind, name, config) =>
        call("addView", () => ({ id: 6, database_id: databaseId, kind: kind as "table", name, config, position: 1 })),
      updateView: (id, name, config) => call(`view ${name} ${config}`, () => Object.assign(server.views.find((view) => view.id === id)!, { name, config })),
      moveView: () => call("moveView", nothing),
      deleteView: (id) => call("deleteView", () => void (server.views = server.views.filter((view) => view.id !== id))),
    },
    notes: {
      createNode: (_space, _parent, _kind, title) => call(`create ${title}`, () => (server.rows.push(makeRow(12, title)), makeRow(12, title).node)),
      duplicateNode: (id) => call("duplicate", () => (server.rows.push(makeRow(13, "copy", { values: { ...row(id).values } })), makeRow(13, "copy").node)),
      trashNode: (id) => call("trash", () => void (server.rows = server.rows.filter((item) => item.node.id !== id))),
      moveNode: (id, _parent, index) =>
        call("move", () => {
          const moved = row(id);
          server.rows = server.rows.filter((item) => item !== moved);
          server.rows.splice(index, 0, moved);
        }),
      renameNode: (id, title) => call(`rename ${title}`, () => ((row(id).node.title = title), row(id).node)),
      getPageProperties: async (id) => structuredClone(properties(id)),
      setPageProperties: (id, change: PropertiesChange) => call(`properties ${JSON.stringify(change)}`, () => (Object.assign(row(id), change), properties(id))),
    },
  };

  const release = async () => {
    control.hold = false;
    gates.splice(0).forEach((open) => open());
    await settle();
  };

  return { server, log, errors, control, deps, release };
}

export const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
