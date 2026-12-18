import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { codeLowlight } from "./code-languages";
import { CodeBlockView } from "./code-block-view";
import "./code-block.css";

export const CodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },
}).configure({ lowlight: codeLowlight, defaultLanguage: null });
