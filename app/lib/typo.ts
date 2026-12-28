/** Ponctuation française : apostrophes courbes, et jamais de « ? » seul en début de ligne */
export const fr = (s: string) => s.replace(/'/g, "’").replace(/ ([?!:;%»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

/** « 1 vote », « 3 votes » (en français, zéro reste au singulier) */
export const plural = (n: number, word: string) => `${n}\u00a0${word}${n > 1 ? "s" : ""}`;

/** Prénoms à citer ; au-delà de quatre, les trois premiers et le nombre d'autres (grosse égalité) */
export const nameParts = (names: readonly string[]) => (names.length > 4 ? [...names.slice(0, 3), plural(names.length - 3, "autre")] : [...names]);

/** « Alice », « Alice et Bob », « Alice, Bob et Chloé », « Alice, Bob, Chloé et 5 autres » */
export function joinNames(names: readonly string[]) {
  const parts = nameParts(names);
  return parts.length < 2 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} et ${parts[parts.length - 1]}`;
}
