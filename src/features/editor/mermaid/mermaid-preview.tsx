import { useEffect, useState } from "react";
import { currentScheme, renderMermaid, type DiagramResult, type DiagramScheme } from "./render-mermaid";
import "./mermaid.css";
import { LiquidFill } from "../../../components/liquid-fill";

const TYPING_PAUSE_MS = 300;

function useScheme(): DiagramScheme {
  const [scheme, setScheme] = useState<DiagramScheme>(currentScheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setScheme(currentScheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    return () => observer.disconnect();
  }, []);
  return scheme;
}

function useDiagram(source: string): DiagramResult | null {
  const scheme = useScheme();
  const [result, setResult] = useState<DiagramResult | null>(null);
  useEffect(() => {
    let current = true;
    const timer = window.setTimeout(() => {
      renderMermaid(source, scheme).then((finished) => current && setResult(finished));
    }, TYPING_PAUSE_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [source, scheme]);
  return result;
}

export function MermaidPreview({ source, onEdit }: { source: string; onEdit: () => void }) {
  const result = useDiagram(source);
  if (!source.trim()) return null;
  if (!result) return <div className="mermaid-preview mermaid-loading"><LiquidFill size="xs" label="Drawing diagram" />Drawing diagram…</div>;
  if ("error" in result) {
    return (
      <div className="mermaid-preview mermaid-error" contentEditable={false}>
        <span>This diagram has a mistake.</span>
        <pre>{result.error}</pre>
      </div>
    );
  }
  return (
    <div
      className="mermaid-preview"
      contentEditable={false}
      onDoubleClick={onEdit}
      dangerouslySetInnerHTML={{ __html: result.svg }}
    />
  );
}
