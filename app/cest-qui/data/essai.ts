import type { Carte, ScrapName } from "../types";

/** Série d'essai, pour tester le jeu sans préparer de photos. Images de public/scrap. */
const essai: { src: ScrapName; name: string }[] = [
  { src: "gatsby", name: "Leonardo DiCaprio" },
  { src: "luigi", name: "Luigi" },
  { src: "bean", name: "Mr. Bean" },
  { src: "speed", name: "IShowSpeed" },
  { src: "macaron", name: "Macaron le glouton" },
  { src: "porc", name: "John Pork" },
  { src: "fry", name: "Fry" },
  { src: "bob", name: "Bob l'éponge" },
];

const PREFIX = "essai-";

export const essaiCartes: Carte[] = essai.map(({ src, name }) => ({ id: PREFIX + src, name }));

/** L'image d'une carte de la série d'essai ; null si c'est une photo de l'album */
export const essaiSrc = (id: string): ScrapName | null => essai.find(({ src }) => PREFIX + src === id)?.src ?? null;
