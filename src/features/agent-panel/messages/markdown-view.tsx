import { GenUI } from "../../genui";
import { parseWidget } from "../../genui/parse-widget";
import { type Block, parseBlocks } from "../model/markdown";
import { InlineText } from "./inline-text";
import { MarkdownTable } from "./markdown-table";

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "heading":
      return <div className={`ap-md-h ap-md-h${Math.min(block.level, 3)}`}><InlineText text={block.text} /></div>;
    case "paragraph":
      return <p><InlineText text={block.text} /></p>;
    case "code": {
      const widget = block.genui && parseWidget(block.text);
      if (widget) return <GenUI widget={widget} />;
      return <pre><code>{block.text}</code></pre>;
    }
    case "quote":
      return <blockquote><InlineText text={block.text} /></blockquote>;
    case "rule":
      return <hr />;
    case "table":
      return <MarkdownTable rows={block.rows} />;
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
