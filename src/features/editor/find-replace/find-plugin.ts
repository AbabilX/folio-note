import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { findMatches, type Match } from "./find-matches";
import { readTextBlocks } from "./text-blocks";

export interface FindState {
  query: string;
  caseSensitive: boolean;
  matches: Match[];
  current: number;
  decorations: DecorationSet;
}

export type FindChange = Partial<Pick<FindState, "query" | "caseSensitive" | "current">>;

export const findPluginKey = new PluginKey<FindState>("find-in-page");

const EMPTY: FindState = { query: "", caseSensitive: false, matches: [], current: -1, decorations: DecorationSet.empty };

function buildDecorations(state: EditorState, matches: Match[], current: number): DecorationSet {
  const decorations = matches.map((match, index) =>
    Decoration.inline(match.from, match.to, { class: index === current ? "find-match find-match-current" : "find-match" }),
  );
  return DecorationSet.create(state.doc, decorations);
}

function keepInRange(current: number, count: number): number {
  if (count === 0) return -1;
  return Math.min(Math.max(current, 0), count - 1);
}

function nextState(transaction: Transaction, previous: FindState, state: EditorState): FindState {
  const change = transaction.getMeta(findPluginKey) as FindChange | undefined;
  if (!change && !transaction.docChanged) return previous;
  const query = change?.query ?? previous.query;
  const caseSensitive = change?.caseSensitive ?? previous.caseSensitive;
  if (!query) return { ...EMPTY, caseSensitive };
  const matches = findMatches(readTextBlocks(state.doc), query, caseSensitive);
  const current = keepInRange(change?.current ?? previous.current, matches.length);
  return { query, caseSensitive, matches, current, decorations: buildDecorations(state, matches, current) };
}

export function createFindPlugin() {
  return new Plugin<FindState>({
    key: findPluginKey,
    state: {
      init: () => EMPTY,
      apply: (transaction, previous, _oldState, newState) => nextState(transaction, previous, newState),
    },
    props: {
      decorations: (state) => findPluginKey.getState(state)?.decorations,
    },
  });
}
