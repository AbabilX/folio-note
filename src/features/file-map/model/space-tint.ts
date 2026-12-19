import { ACCENTS } from "../../settings/model/accents";

export function spaceTintColor(spaceIndex: number): string {
  const count = ACCENTS.length;
  const safe = ((spaceIndex % count) + count) % count;
  return ACCENTS[safe].hex;
}
