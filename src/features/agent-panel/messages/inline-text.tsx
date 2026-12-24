import { Fragment } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { openExternalLink } from "../../editor/link-card/open-external-link";
import { pageIdFromMentionHref } from "../../editor/page-mention/mention-href";
import { parseInline } from "../model/markdown";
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

export function InlineText({ text }: { text: string }) {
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
