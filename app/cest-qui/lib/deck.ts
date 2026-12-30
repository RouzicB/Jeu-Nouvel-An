/**
 * La présentation est une simple suite de slides numérotées :
 * 0 = accueil avec le QR code, puis photo 1, réponse 1, photo 2, réponse 2…, et le podium à la fin.
 */
export type SlideRef = { kind: "lobby" } | { kind: "photo" | "reveal"; index: number } | { kind: "final" };

export const slideCount = (photoCount: number) => 2 + photoCount * 2;

export function slideAt(slide: number, photoCount: number): SlideRef {
  if (slide <= 0) return { kind: "lobby" };
  if (slide >= slideCount(photoCount) - 1) return { kind: "final" };
  return { kind: slide % 2 === 1 ? "photo" : "reveal", index: Math.floor((slide - 1) / 2) };
}
