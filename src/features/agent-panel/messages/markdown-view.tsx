import { Fragment } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { type Block, parseBlocks, parseInline } from "../model/markdown";

function pageIdFromLink(href: string): number | null {
  const match = /^cairn:\/\/page\/(\d+)$/.exec(href);
  return match ? Number(match[1]) : null;
}

function InlineText({ text }: { text: string }) {
  const select = useTreeStore((state) => state.select);
  return (
    <>
      {parseInline(text).map((part, index) => {
        if (part.type === "strong") return <strong key={index}>{part.text}</strong>;
        if (part.type === "em") return <em key={index}>{part.text}</em>;
        if (part.type === "code") return <code key={index}>{part.text}</code>;
        if (part.type === "link") {
          const pageId = pageIdFromLink(part.href);
          if (pageId === null) return <span key={index} className="ap-md-link" title={part.href}>{part.text}</span>;
          return <button key={index} className="ap-md-link ap-md-page" onClick={() => select(pageId)}>{part.text}</button>;
        }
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
