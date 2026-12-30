import type { Player, Score } from "../types";

/** Une photo trouvée = un point. `winners` : qui a trouvé chaque photo. À égalité, même place et ordre alphabétique. */
export function rank(players: readonly Player[], winners: readonly string[]): Score[] {
  const scores = players.map((p) => ({ ...p, points: winners.filter((id) => id === p.id).length }));
  return scores
    .map((s) => ({ ...s, rank: 1 + scores.filter((other) => other.points > s.points).length }))
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "fr"));
}
