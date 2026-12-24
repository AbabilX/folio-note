import { useRef, useState, type Ref } from "react";
import { LiquidFill } from "../../../components/liquid-fill";
import { useCoverUrl } from "../../database/views/gallery/use-cover-url";
import { GRADIENT_NAMES, type GradientName, type PageCover } from "./model/cover";
import "../text-color/text-colors.css";
import "./gradients.css";

type Picture = Extract<PageCover, { kind: "image" }>;

const GradientArt = ({ name }: { name: GradientName }) => <span className="page-cover-art" data-gradient={name} />;

function PictureArt({ cover, imageRef }: { cover: Picture; imageRef?: Ref<HTMLImageElement> }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const { url, failed, fail } = useCoverUrl(boxRef, cover.id);
  const [loaded, setLoaded] = useState(false);
  if (failed) return <GradientArt name={GRADIENT_NAMES[0]} />;
  return (
    <span ref={boxRef} className="page-cover-picture">
      {!loaded && <LiquidFill size="sm" label="Loading picture" />}
      {url && (
        <img
          ref={imageRef}
          className="page-cover-art"
          src={url}
          alt=""
          draggable={false}
          data-loaded={loaded}
          style={{ objectPosition: `50% ${cover.y}%` }}
          onLoad={() => setLoaded(true)}
          onError={fail}
        />
      )}
    </span>
  );
}

export function CoverArt({ cover, imageRef }: { cover: PageCover; imageRef?: Ref<HTMLImageElement> }) {
  if (cover.kind === "gradient") return <GradientArt name={cover.name} />;
  return <PictureArt key={cover.id} cover={cover} imageRef={imageRef} />;
}
