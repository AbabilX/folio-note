import { InputRule } from "@tiptap/core";
import { MathBlockNode, MathInlineNode } from "./math-schema";
import { mathView } from "./math-view";
import "./math.css";

const TYPED_INLINE_MATH = /(?:^|[^$\\])\$([^\s$](?:[^$]*[^\s$])?)\$$/;

export const MathInline = MathInlineNode.extend({
  addNodeView() {
    return mathView(false);
  },

  addInputRules() {
    return [
      new InputRule({
        find: TYPED_INLINE_MATH,
        handler: ({ state, range, match }) => {
          const start = range.to - match[1].length - 2;
          state.tr.replaceWith(start, range.to, this.type.create({ latex: match[1] }));
        },
      }),
    ];
  },
});

export const MathBlock = MathBlockNode.extend({
  addNodeView() {
    return mathView(true);
  },
});
