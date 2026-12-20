import { getSchema } from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";
import type { JSONContent } from "@tiptap/react";
import { buildExtensions } from "../../editor/editor-extensions";

let cachedSchema: Schema | null = null;

function editorSchema(): Schema {
  cachedSchema ??= getSchema(buildExtensions(() => undefined));
  return cachedSchema;
}

export function normalizeDoc(doc: JSONContent): JSONContent {
  try {
    return editorSchema().nodeFromJSON(doc).toJSON() as JSONContent;
  } catch {
    return doc;
  }
}
