import type { Screen } from "../types";

/**
 * La présentation est une simple suite de slides numérotées :
 * 0 = accueil avec le QR code, puis question 1, résultat 1, question 2, résultat 2…, et le palmarès à la fin.
 */
export type SlideRef = { kind: "lobby" } | { kind: "question" | "result"; index: number } | { kind: "final" };

/** Sur la télé, le nom tombe après ce délai (en secondes) ; les téléphones attendent autant pour ne rien dévoiler */
export const REVEAL = 1.3;

export const slideCount = (questionCount: number) => 2 + questionCount * 2;

export function slideAt(slide: number, questionCount: number): SlideRef {
  if (slide <= 0) return { kind: "lobby" };
  if (slide >= slideCount(questionCount) - 1) return { kind: "final" };
  return { kind: slide % 2 === 1 ? "question" : "result", index: Math.floor((slide - 1) / 2) };
}

/** Le collage à montrer : une question et son résultat partagent le même, à l'écran comme sur les téléphones */
export const collageIdOf = (screen: Screen): string =>
  screen.kind === "lobby" ? "accueil" : screen.kind === "final" ? "final" : screen.id;
