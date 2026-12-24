import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { LiquidFill } from "../../../components/liquid-fill";
import { useTreeStore } from "../../../stores/tree-store";
import type { ToolCard } from "../model/agent-types";
import type { EditCardModel } from "../model/edit-card";
import "./edit-diff.css";

interface EditDiffCardProps {
  tool: ToolCard;
  card: EditCardModel;
  waiting?: boolean;
}

export function EditDiffCard({ tool, card, waiting = false }: EditDiffCardProps) {
  const select = useTreeStore((state) => state.select);
  const running = !waiting && (tool.status === "running" || tool.status === "pending");

  return (
    <div className={`ap-diff${running ? " ap-diff-busy" : ""}`}>
      <div className="ap-diff-head">
        {running ? (
          <LiquidFill size="sm" label="Editing" />
        ) : (
          <HugeiconsIcon className="ap-diff-icon" icon={card.kind === "file" ? File01Icon : Note01Icon} size={13} strokeWidth={1.8} />
        )}
        {card.pageId !== null ? (
          <button type="button" className="ap-diff-title" onClick={() => select(card.pageId!)}>
            {card.title}
          </button>
        ) : (
          <span className="ap-diff-title">{card.title}</span>
        )}
        {card.added > 0 && <span className="ap-diff-add">+{card.added}</span>}
        {card.removed > 0 && <span className="ap-diff-del">-{card.removed}</span>}
        {running && <span className="ap-diff-status">Editing…</span>}
        {waiting && <span className="ap-diff-status">Waiting for you</span>}
      </div>
      {card.lines.length > 0 && (
        <div className="ap-diff-body">
          {card.lines.map((line, index) => (
            <div key={`${line.number}-${index}`} className={`ap-diff-line${line.sign === "+" ? " ap-diff-line-add" : ""}`}>
              <span className="ap-diff-num">{line.number}</span>
              <span className="ap-diff-sign">{line.sign}</span>
              <span className="ap-diff-code">{line.text || " "}</span>
            </div>
          ))}
          {card.moreCount > 0 && <div className="ap-diff-more">… {card.moreCount} more lines</div>}
        </div>
      )}
    </div>
  );
}
