import { GenUI } from "../../genui";
import { parseWidget } from "../../genui/parse-widget";
import { widgetProblem } from "../../genui/widget-problem";
import { NodeViewContent, NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { useState, type ReactNode } from "react";
import { MermaidPreview } from "../mermaid/mermaid-preview";
import { languageChoices } from "./code-languages";

interface CodeBlockViewProps extends ReactNodeViewProps {
  /** Shown in a page that is only read (the web viewer), in place of "Edit source". */
  readerTool?: ReactNode;
}

export function CodeBlockView({ node, updateAttributes, editor, readerTool }: CodeBlockViewProps) {
  const language = (node.attrs.language as string | null) || "";
  const isDiagram = language === "mermaid";
  const source = node.textContent;
  const [editingSource, setEditingSource] = useState(() => !source.trim());
  const widget = language === "genui" ? parseWidget(source) : null;
  const problem = language === "genui" && !readerTool ? widgetProblem(source) : null;
  const showDiagram = (isDiagram || widget) && !editingSource && source.trim() !== "";
  return (
    <NodeViewWrapper className="code-block" data-diagram={showDiagram ? "shown" : undefined}>
      {readerTool}
      {(isDiagram || widget) && !readerTool && (
        <button
          type="button"
          className="mermaid-toggle"
          contentEditable={false}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setEditingSource(!editingSource)}
        >
          {editingSource ? (widget ? "Preview" : "Show diagram") : "Edit source"}
        </button>
      )}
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
      {isDiagram && source.trim() !== "" && <MermaidPreview source={source} onEdit={() => !readerTool && setEditingSource(true)} />}
      {widget && showDiagram && <GenUI widget={widget} />}
      {problem && <div className="genui-problem" contentEditable={false} role="status">{problem}</div>}
      <pre>
        <NodeViewContent<"code"> as="code" className={language ? `language-${language}` : undefined} />
      </pre>
    </NodeViewWrapper>
  );
}
