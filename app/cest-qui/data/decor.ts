import type { Fond, Scotch } from "../types";

/** Le papier et le scotch changent à chaque photo, dans cet ordre puis en boucle. « cerise » est gardé pour l'accueil, le podium et le buzzer. */
const decors: { fond: Fond; scotch: Scotch }[] = [
  { fond: "ciel", scotch: "losanges" },
  { fond: "beurre", scotch: "feuilles" },
  { fond: "lilas", scotch: "bleu" },
  { fond: "peche", scotch: "etoiles" },
  { fond: "sauge", scotch: "vert" },
  { fond: "rose", scotch: "rayures" },
];

export const accueil = { fond: "cerise", scotch: "etoiles" } as const;

/** Décor de la photo numéro `number` (à partir de 1) */
export const decorOf = (number: number) => decors[(number - 1) % decors.length];
