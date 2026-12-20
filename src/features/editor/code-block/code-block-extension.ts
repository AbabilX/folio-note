import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { codeLowlight } from "./code-languages";
import { CodeBlockView } from "./code-block-view";
import { selectCodeBlockContent } from "./code-select-all";
import "./code-block.css";

export const CodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },

  addKeyboardShortcuts() {
    return { ...this.parent?.(), "Mod-a": () => selectCodeBlockContent(this.editor) };
  },
}).configure({ lowlight: codeLowlight, defaultLanguage: null });
