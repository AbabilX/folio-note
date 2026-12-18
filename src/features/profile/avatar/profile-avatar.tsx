import { useEffect, useState } from "react";
import { fileUrl } from "../../../lib/api-notes";
import { loadAttachment } from "../../../lib/attachment-cache";
import { initialOf } from "../model/profile-name";
import "./profile-avatar.css";

interface ProfileAvatarProps {
  name: string;
  imageId: string | null;
  size: number;
  className?: string;
}

function useImageUrl(imageId: string | null): string {
  const [url, setUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    setUrl("");
    if (!imageId) return;
    loadAttachment(imageId)
      .then((attachment) => !cancelled && setUrl(attachment.kind === "image" ? fileUrl(attachment) : ""))
      .catch(() => !cancelled && setUrl(""));
    return () => {
      cancelled = true;
    };
  }, [imageId]);

  return url;
}

export function ProfileAvatar({ name, imageId, size, className = "" }: ProfileAvatarProps) {
  const url = useImageUrl(imageId);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.44) };

  if (url) return <img className={`profile-avatar ${className}`} style={style} src={url} alt="" draggable={false} />;
  return (
    <span className={`profile-avatar profile-avatar-letter ${className}`} style={style} aria-hidden="true">
      {initialOf(name)}
    </span>
  );
}
