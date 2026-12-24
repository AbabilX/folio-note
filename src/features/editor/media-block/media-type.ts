import { extensionOf } from "../../viewers/file-info/file-info";

export type MediaType = "audio" | "video";

const AUDIO = ["mp3", "m4a", "wav", "ogg", "aac", "flac"];
const VIDEO = ["mp4", "m4v", "mov", "webm"];

export function mediaTypeOf(name: string): MediaType | null {
  const extension = extensionOf(name);
  if (AUDIO.includes(extension)) return "audio";
  return VIDEO.includes(extension) ? "video" : null;
}
