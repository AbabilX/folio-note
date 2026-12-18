import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useEffect, useState } from "react";
import { fileUrl } from "../../lib/api-notes";
import { loadAttachment } from "../../lib/attachment-cache";
import "./node-icon.css";

interface ImageIconProps {
  imageId: string;
  fallback: IconSvgElement;
  size: number;
  strokeWidth: number;
}

export function ImageIcon({ imageId, fallback, size, strokeWidth }: ImageIconProps) {
  const [url, setUrl] = useState("");
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setUrl("");
    setBroken(false);
    loadAttachment(imageId)
      .then((attachment) => !cancelled && setUrl(attachment.kind === "image" ? fileUrl(attachment) : ""))
      .catch(() => !cancelled && setBroken(true));
    return () => {
      cancelled = true;
    };
  }, [imageId]);

  if (broken || !url) return <HugeiconsIcon icon={fallback} size={size} strokeWidth={strokeWidth} />;
  return <img className="node-icon-image" src={url} alt="" width={size} height={size} draggable={false} onError={() => setBroken(true)} />;
}
