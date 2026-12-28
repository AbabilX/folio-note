import { ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { CodeBlock } from "../../features/editor/code-block/code-block-extension";
import { CodeBlockView } from "../../features/editor/code-block/code-block-view";
import { CopyCode } from "./copy-code";

function ReadOnlyCodeBlock(props: ReactNodeViewProps) {
  return <CodeBlockView {...props} readerTool={<CopyCode code={props.node.textContent} />} />;
}

export const ViewerCodeBlock = CodeBlock.extend({
  addNodeView() {
    return ReactNodeViewRenderer(ReadOnlyCodeBlock);
  },
});
