import type { MediaType } from "./media-type";

const FIRST_PICTURE = "#t=0.001";

export function mediaSource(url: string, type: MediaType): string {
  return type === "video" ? url + FIRST_PICTURE : url;
}
