import { Fragment } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { openExternalLink } from "../../editor/link-card/open-external-link";
import { pageIdFromMentionHref } from "../../editor/page-mention/mention-href";
import { type Block, parseBlocks, parseInline } from "../model/markdown";
import { PageChip } from "../tool-step/page-chip";

function LinkPart({ text, href }: { text: string; href: string }) {
  const nodes = useTreeStore((state) => state.nodes);
  const pageId = pageIdFromMentionHref(href);
  if (pageId !== null) {
    const node = nodes.find((item) => item.id === pageId);
    return <PageChip text={node?.title || text} node={node} />;
  }
  return (
    <button type="button" className="ap-md-link" title={href} onClick={() => openExternalLink(href)}>
      {text}
    </button>
  );
}

function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((part, index) => {
        if (part.type === "strong") return <strong key={index}>{part.text}</strong>;
        if (part.type === "em") return <em key={index}>{part.text}</em>;
        if (part.type === "code") return <code key={index}>{part.text}</code>;
        if (part.type === "link") return <LinkPart key={index} text={part.text} href={part.href} />;
        return <Fragment key={index}>{part.text}</Fragment>;
      })}
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "heading":
      return <div className={`ap-md-h ap-md-h${Math.min(block.level, 3)}`}><InlineText text={block.text} /></div>;
    case "paragraph":
      return <p><InlineText text={block.text} /></p>;
    case "code":
      return <pre><code>{block.text}</code></pre>;
    case "quote":
      return <blockquote><InlineText text={block.text} /></blockquote>;
    case "rule":
      return <hr />;
    case "table":
      return (
        <div className="ap-md-table">
          <table>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}><InlineText text={cell} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List>
          {block.items.map((item, index) => (
            <li key={index} className={item.checked === null ? "" : "ap-md-task"}>
              {item.checked !== null && <input type="checkbox" checked={item.checked} readOnly tabIndex={-1} />}
              <InlineText text={item.text} />
            </li>
          ))}
        </List>
      );
    }
  }
}

export function MarkdownView({ text }: { text: string }) {
  return (
    <div className="ap-md">
      {parseBlocks(text).map((block, index) => <BlockView key={index} block={block} />)}
    </div>
  );
}
