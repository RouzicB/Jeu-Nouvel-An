/** Ponctuation française : apostrophes courbes, et jamais de « ? » seul en début de ligne */
export const fr = (s: string) => s.replace(/'/g, "’").replace(/ ([?!:;%»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

/** « 1 vote », « 3 votes » (en français, zéro reste au singulier) */
export const plural = (n: number, word: string) => `${n}\u00a0${word}${n > 1 ? "s" : ""}`;

/** Qui citer dans une égalité : tout le monde jusqu'à quatre, les trois premiers au-delà */
export const cited = <T>(list: readonly T[]) => (list.length > 4 ? list.slice(0, 3) : [...list]);

/** Prénoms à citer, avec le nombre d'autres pour une grosse égalité */
export function nameParts(names: readonly string[]) {
  const shown = cited(names);
  const rest = names.length - shown.length;
  return rest > 0 ? [...shown, plural(rest, "autre")] : shown;
}

/** « Alice », « Alice et Bob », « Alice, Bob et Chloé », « Alice, Bob, Chloé et 5 autres » */
export function joinNames(names: readonly string[]) {
  const parts = nameParts(names);
  return parts.length < 2 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} et ${parts[parts.length - 1]}`;
}
