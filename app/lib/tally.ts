import type { Player, Score } from "../types";

/** Un vote : qui a voté → pour qui (identifiants) */
export type Votes = Record<string, string>;

/** Ne garde que les votes entre personnes encore dans la partie */
export function validVotes(players: readonly Player[], votes: Votes): Votes {
  const ids = new Set(players.map((p) => p.id));
  return Object.fromEntries(Object.entries(votes).filter(([from, to]) => ids.has(from) && ids.has(to)));
}

/** Personnes citées, de la plus à la moins citée ; à égalité, ordre alphabétique */
export function rank(players: readonly Player[], votes: Votes): Score[] {
  const counts = new Map<string, number>();
  for (const target of Object.values(validVotes(players, votes))) counts.set(target, (counts.get(target) ?? 0) + 1);
  return players
    .filter((p) => counts.has(p.id))
    .map((p) => ({ ...p, votes: counts.get(p.id)! }))
    .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "fr"));
}

/** La personne en tête, ou plusieurs en cas d'égalité */
export const winnersOf = (ranking: readonly Score[]): Player[] =>
  ranking.filter((s) => s.votes === ranking[0].votes).map(({ id, name, emoji, photo }) => ({ id, name, emoji, photo }));
