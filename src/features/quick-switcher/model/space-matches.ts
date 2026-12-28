import type { Space } from "../../../lib/types";

export function spaceMatches(spaces: Space[], recentIds: number[], query: string): Space[] {
  const search = query.trim().toLowerCase();
  const recentRank = new Map(recentIds.map((id, index) => [id, index]));
  const rank = (space: Space) => recentRank.get(space.id) ?? recentIds.length;
  return spaces.filter((space) => space.name.toLowerCase().includes(search))
    .sort((a, b) => rank(a) - rank(b));
}
