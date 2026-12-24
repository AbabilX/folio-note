import { describe, expect, test } from "bun:test";
import { createRowFields } from "../../editor/page-properties/row-fields/create-row-fields";
import { makeOption } from "../model/test-fixtures";
import { createDatabaseStore } from "./database-store";
import { createFakeDatabase, settle } from "./fake-database";

const [red, agent, mine] = [makeOption(1, "Red"), makeOption(2, "Agent"), makeOption(3, "Mine")];

describe("an option an agent added a moment ago", () => {
  test("stays when the field is renamed before the table reloads", async () => {
    const { deps, server } = createFakeDatabase();
    const store = createDatabaseStore(deps);
    store.getState().open(1);
    await settle();
    server.fields[1].options.push(agent);
    await store.getState().updateField(1, 2, "Kinds", [red]);
    expect(server.fields[1]).toMatchObject({ name: "Kinds", options: [red, agent] });
  });

  test("goes when the user saw it and removed it", async () => {
    const { deps, server } = createFakeDatabase();
    server.fields[1].options.push(agent);
    const store = createDatabaseStore(deps);
    store.getState().open(1);
    await settle();
    await store.getState().updateField(1, 2, "Labels", [red]);
    expect(server.fields[1].options).toEqual([red]);
  });

  test("stays when the row page adds an option", async () => {
    const { deps, server } = createFakeDatabase();
    const calls = {
      rowFields: async () => structuredClone({ database: server.node, fields: server.fields, values: {} }),
      setValue: deps.databases.setValue,
      updateField: deps.databases.updateField,
    };
    const row = createRowFields({ pageId: 10, calls, onChange: () => undefined, onError: () => undefined, onSaved: () => undefined });
    await row.load();
    server.fields[1].options.push(agent);
    row.setOptions(2, [red, mine]);
    await settle();
    expect(server.fields[1].options).toEqual([red, mine, agent]);
  });
});
