import { NodeViewContent, NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { languageChoices } from "./code-languages";

export function CodeBlockView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  const language = (node.attrs.language as string | null) || "";
  return (
    <NodeViewWrapper className="code-block">
      <select
        className="code-block-language"
        contentEditable={false}
        disabled={!editor.isEditable}
        value={language}
        aria-label="Code language"
        onChange={(event) => updateAttributes({ language: event.target.value || null })}
      >
        <option value="">Plain text</option>
        {languageChoices(language).map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.label}
          </option>
        ))}
      </select>
      <pre>
        <NodeViewContent<"code"> as="code" className={language ? `language-${language}` : undefined} />
      </pre>
    </NodeViewWrapper>
  );
}
