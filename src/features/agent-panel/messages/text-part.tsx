import { splitLeadLine } from "../model/lead-line";
import { MarkdownView } from "./markdown-view";
import "./text-part.css";

export function TextPart({ text }: { text: string }) {
  const { lead, body } = splitLeadLine(text);
  return (
    <>
      {lead && (
        <div className="ap-lead-line" title={lead}>
          <span className="ap-lead-tag">Thinking</span>
          <span>{lead}</span>
        </div>
      )}
      <MarkdownView text={body} />
    </>
  );
}
