import { useEffect, useRef } from "react";
import { fileUrl } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";
import type { MediaType } from "./media-type";
import { keepEventsInPlayer } from "./player-events";
import "./media-block.css";

interface MediaPlayerProps {
  attachment: Attachment;
  type: MediaType;
  onUnplayable: () => void;
}

export function MediaPlayer({ attachment, type, onUnplayable }: MediaPlayerProps) {
  const playerRef = useRef<HTMLVideoElement>(null);
  const Player = type;

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const releaseEvents = keepEventsInPlayer(player);
    player.src = fileUrl(attachment);
    return () => {
      releaseEvents();
      player.pause();
      player.removeAttribute("src");
      player.load();
    };
  }, [attachment]);

  return <Player ref={playerRef} className={`media-player media-player-${type}`} controls preload="metadata" playsInline onError={onUnplayable} aria-label={attachment.name} />;
}
