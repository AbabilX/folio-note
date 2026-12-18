import { ToggleNode } from "./toggle-schema";
import { toggleView } from "./toggle-view";
import "./toggle.css";

export const Toggle = ToggleNode.extend({
  addNodeView() {
    return toggleView;
  },

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        if (!empty || $from.parent.type.name !== "detailsSummary") return false;
        const bodyStart = $from.after();
        return editor.chain().insertContentAt(bodyStart, { type: "paragraph" }).setTextSelection(bodyStart + 1).run();
      },
    };
  },
});
