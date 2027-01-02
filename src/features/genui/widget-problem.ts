import { parseWidget, WIDGET_TYPES, MAX_SOURCE_LENGTH } from "./parse-widget";

/** Why a GenUI block shows as code, in words for the person editing it. */
export function widgetProblem(source: string): string | null {
  if (!source.trim() || parseWidget(source)) return null;
  if (source.length > MAX_SOURCE_LENGTH) return "The block is too long.";
  let widget: { type?: unknown } | null;
  try {
    widget = JSON.parse(source);
  } catch {
    return "This is not valid JSON. Look for a missing comma, quote or bracket.";
  }
  if (!WIDGET_TYPES.some((type) => type === widget?.type)) return `The type must be one of: ${WIDGET_TYPES.join(", ")}.`;
  return `The fields do not fit the type "${widget?.type}". Insert a template with /genui to compare.`;
}
