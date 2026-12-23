import { tagKey } from "../../../lib/tag-key";

export function textKey(text: string): string {
  return tagKey(text.normalize("NFC"));
}
