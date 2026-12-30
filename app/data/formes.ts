import type { Place } from "../types";

/**
 * Les mises en page du côté images. Chaque question en choisit une dans collages.ts (« forme »),
 * et ses images prennent les places dans l'ordre. x et y : centre, en % de la zone. w : largeur, en % d'un écran 16/9. r : rotation.
 * h : hauteur maximale d'une photo, pour qu'une image haute ne vienne pas recouvrir ses voisines. cote : où écrire la légende.
 */
export const formes = {
  /** Une seule photo, au milieu */
  seul: [{ cadre: "polaroid", x: 52, y: 47, w: 25, r: 3, scotch: true }],
  /** Une grosse photo ronde en haut, une photo en hauteur dessous */
  bulle: [
    { cadre: "rond", x: 61, y: 25, w: 25.5, r: 0 },
    { cadre: "photo", x: 37, y: 73.5, w: 19, h: 22, r: -4, scotch: true },
  ],
  /** Un polaroid et un petit dessin posé sur le papier */
  polaroid: [
    { cadre: "polaroid", x: 52, y: 37, w: 26, r: 3, scotch: true },
    { cadre: "dessin", x: 30, y: 82, w: 13, r: -4 },
  ],
  /** L'image occupe tout le côté */
  affiche: [{ cadre: "plein", x: 54, y: 84, w: 40, r: -3 }],
  /** Avant, après */
  duo: [
    { cadre: "polaroid", x: 36, y: 25, w: 19, r: -5, scotch: true },
    { cadre: "polaroid", x: 67, y: 69, w: 19, r: 4 },
  ],
  /** Bande de photomaton : les trois images se suivent */
  bande: [
    { cadre: "bande", x: 52, y: 47, w: 16, r: 3 },
    { cadre: "bande", x: 52, y: 47, w: 16, r: 3 },
    { cadre: "bande", x: 52, y: 47, w: 16, r: 3 },
  ],
  /** Une photo large, une petite dessous */
  vrac: [
    { cadre: "photo", x: 54, y: 27, w: 30, h: 24, r: -3, scotch: true },
    { cadre: "photo", x: 40, y: 73, w: 17, h: 18, r: 6 },
  ],
  /** Une grande photo ronde */
  assiette: [
    { cadre: "rond", x: 56, y: 35, w: 31, r: 0 },
    { cadre: "photo", x: 34, y: 80, w: 19, h: 13, r: -5 },
  ],
  /** Une grande image à lire, un téléphone à côté */
  pancarte: [
    { cadre: "photo", x: 53, y: 30, w: 28, h: 27, r: -3, scotch: true },
    { cadre: "telephone", x: 74, y: 76, w: 10.5, r: 6 },
  ],
  /** Un grand téléphone, une petite photo ronde */
  telephone: [
    { cadre: "telephone", x: 43, y: 44, w: 21, r: -4 },
    { cadre: "rond", x: 77, y: 76, w: 13, r: 0 },
  ],
  /** Un dessin au trait, directement sur le papier */
  dessin: [
    { cadre: "dessin", x: 53, y: 31, w: 34, r: 0 },
    { cadre: "rond", x: 62, y: 72, w: 15, r: 0 },
  ],
  /** Une très grande photo, une petite posée sur son coin */
  geant: [
    { cadre: "photo", x: 57, y: 37, w: 26, h: 33, r: 4, scotch: true },
    { cadre: "photo", x: 29, y: 71, w: 15, h: 15.5, r: -6 },
  ],
  /** Trois photos rondes empilées, comme un bonhomme de neige */
  totem: [
    { cadre: "rond", x: 50, y: 18, w: 16.2, r: 0, cote: "droite" },
    { cadre: "rond", x: 50, y: 45, w: 16.2, r: 0, cote: "gauche" },
    { cadre: "rond", x: 50, y: 72, w: 16.2, r: 0, cote: "droite" },
  ],
  /** Une grande radio accrochée sans cadre, un polaroid dessous */
  radio: [
    { cadre: "polaroid", x: 33, y: 75, w: 18.5, r: -5, scotch: true },
    { cadre: "dessin", x: 59, y: 25.5, w: 22.5, r: 3 },
  ],
  /** Deux images qui se partagent tout le côté */
  moitie: [
    { cadre: "case", x: 0, y: 0, w: 40, r: -2 },
    { cadre: "case", x: 0, y: 0, w: 40, r: 2 },
  ],
  /** Tout le côté en trois cases : une large, deux petites */
  mosaique: [
    { cadre: "case", x: 0, y: 0, w: 40, r: -2 },
    { cadre: "case", x: 0, y: 0, w: 17, r: 2 },
    { cadre: "case", x: 0, y: 0, w: 17, r: -2 },
  ],
  /** Une photo ronde, une photo large qui répond */
  champ: [
    { cadre: "rond", x: 37, y: 26, w: 20, r: 0 },
    { cadre: "photo", x: 57, y: 68, w: 29, h: 20, r: 3, scotch: true },
  ],
  /** Une grande photo en hauteur, une petite à cheval sur le coin */
  dialogue: [
    { cadre: "photo", x: 60, y: 57, w: 24, h: 31, r: 3 },
    { cadre: "photo", x: 37, y: 17, w: 23, h: 15, r: -4, scotch: true },
  ],
  /** Une fenêtre d'ordinateur (la légende va dans la barre du haut), une photo dessous */
  ordinateur: [
    { cadre: "fenetre", x: 53, y: 28, w: 33, r: 0 },
    { cadre: "photo", x: 37, y: 74, w: 17, h: 17, r: -5 },
  ],
  /** Un personnage détouré, debout sur le papier, et une photo */
  danse: [
    { cadre: "dessin", x: 34, y: 27, w: 22, r: 0 },
    { cadre: "photo", x: 64, y: 65, w: 21, h: 20.5, r: 4, scotch: true, cote: "gauche" },
  ],
  /** Une image qui traverse tout le côté, une photo ronde au-dessus */
  bandeau: [
    { cadre: "bandeau", x: 50, y: 69, w: 40, r: -3 },
    { cadre: "rond", x: 35, y: 19.5, w: 16.5, r: 0, cote: "droite" },
  ],
  /** Palmarès : une affiche et un polaroid (zone plus étroite) */
  cinema: [
    { cadre: "photo", x: 56, y: 33, w: 21, r: -3, scotch: true },
    { cadre: "polaroid", x: 62, y: 79, w: 12.5, r: 5 },
  ],
} satisfies Record<string, Place[]>;
