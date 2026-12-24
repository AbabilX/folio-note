import { useRef } from "react";
import { LiquidFill } from "../../../../components/liquid-fill/liquid-fill";
import type { DatabaseRow } from "../../../../lib/types";
import { CoverArt } from "../../../editor/page-cover/cover-art";
import { parseLayout } from "../../../page-menu/model/page-layout";
import { useCoverUrl } from "./use-cover-url";

const TextCover = ({ text }: { text: string }) => <span className="db-cover db-cover-text">{text}</span>;

function ImageCover({ imageId, preview }: { imageId: string; preview: string }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const { url, failed, fail } = useCoverUrl(boxRef, imageId);
  if (failed) return <TextCover text={preview} />;
  return (
    <span ref={boxRef} className="db-cover">
      {url ? <img src={url} alt="" loading="lazy" draggable={false} onError={fail} /> : <LiquidFill size="sm" label="Loading picture" />}
    </span>
  );
}

export function Cover({ row }: { row: DatabaseRow }) {
  const { cover } = parseLayout(row.node.layout);
  if (cover) {
    return (
      <span className="db-cover">
        <CoverArt cover={cover} />
      </span>
    );
  }
  if (row.image) return <ImageCover imageId={row.image} preview={row.preview} />;
  return <TextCover text={row.preview} />;
}
