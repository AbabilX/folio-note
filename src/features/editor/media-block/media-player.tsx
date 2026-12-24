import { useEffect, useRef } from "react";
import { fileUrl } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";
import { mediaSource } from "./media-source";
import type { MediaType } from "./media-type";
import { keepEventsInPlayer } from "./player-events";
import { watchStart } from "./watch-start";
import "./media-block.css";

interface MediaPlayerProps {
  attachment: Attachment;
  type: MediaType;
  onUnplayable: () => void;
}

export function MediaPlayer({ attachment, type, onUnplayable }: MediaPlayerProps) {
  const playerRef = useRef<HTMLVideoElement>(null);
  const Player = type;
  const onStuck = useRef(onUnplayable);
  onStuck.current = onUnplayable;

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const releaseEvents = keepEventsInPlayer(player);
    const stopWatching = watchStart(player, () => onStuck.current());
    player.src = mediaSource(fileUrl(attachment), type);
    return () => {
      releaseEvents();
      stopWatching();
      player.pause();
      player.removeAttribute("src");
      player.load();
    };
  }, [attachment, type]);

  return <Player ref={playerRef} className={`media-player media-player-${type}`} controls preload="metadata" playsInline onError={onUnplayable} aria-label={attachment.name} />;
}
