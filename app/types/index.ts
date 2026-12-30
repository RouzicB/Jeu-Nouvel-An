import type sizes from "../data/scrap-sizes.json";
import type { formes } from "../data/formes";

/** Nom d'une image de public/scrap (sans « .webp ») */
export type ScrapName = keyof typeof sizes;
/** Papier de fond d'une slide (fond-….webp) */
export type Fond = "rose" | "beurre" | "ciel" | "sauge" | "lilas" | "peche" | "cerise";
export type Forme = keyof typeof formes;
export type Scotch = "etoiles" | "feuilles" | "losanges" | "vert" | "bleu" | "rayures" | "brun";

/** Une image et sa légende au feutre */
export interface Cliche {
  src: ScrapName;
  legende?: string;
  /** Partie à garder quand l'image est rognée, en CSS (« 10% 50% » : plutôt à gauche) */
  cadrage?: string;
}

export type Cadre = "polaroid" | "photo" | "rond" | "telephone" | "dessin" | "plein" | "bande" | "case" | "fenetre" | "bandeau";

export interface Place {
  cadre: Cadre;
  x: number;
  y: number;
  w: number;
  /** Hauteur maximale (cadre « photo ») */
  h?: number;
  r: number;
  scotch?: boolean;
  /** Légende sur le côté plutôt qu'en bas */
  cote?: "gauche" | "droite";
}

export interface Collage {
  fond: Fond;
  scotch: Scotch;
  /** Mise en page, à choisir dans data/formes.ts */
  forme: Forme;
  /** Dans l'ordre des places de la forme */
  images: Cliche[];
  /** L'image qui accompagne le résultat */
  resultat: Cliche & { cadre: "polaroid" | "photo" | "rond" };
}

export interface Question {
  /** Identifiant stable : les votes y sont rattachés, ne pas le changer pendant une soirée */
  id: string;
  /** « Qui est le … ? » */
  text: string;
  /** Titre décerné au palmarès, sans genre : « Prix du retard » */
  prize: string;
  /** Blagues affichées avec le résultat ; {nom} devient le ou les prénoms élus, {a|ont} s'accorde. Une seule est tirée par soirée. */
  remarks: string[];
}

export interface Player {
  id: string;
  name: string;
  /** Au plus l'un des deux, choisi à l'inscription ; « photo » est une adresse */
  emoji?: string;
  photo?: string;
}

export interface Score extends Player {
  votes: number;
}

/** Ce que montre la slide en cours, à l'écran comme sur les téléphones */
export type Screen =
  | { kind: "lobby" }
  /** Pendant le vote, seul le nombre de votants circule : personne ne peut voir la tendance */
  | { kind: "question"; id: string; number: number; total: number; text: string; voted: number }
  | {
      kind: "result";
      /** Identifiant de la question : choisit le collage */
      id: string;
      number: number;
      total: number;
      text: string;
      /** Personnes ayant reçu au moins une voix, de la plus à la moins citée */
      ranking: Score[];
      votes: number;
      winners: Player[];
      remark: string;
      /** Petit commentaire en plus, selon la tournure du vote (unanimité, vote pour soi…) */
      aside: string | null;
    }
  | {
      kind: "final";
      prizes: { prize: string; names: string }[];
      /** Qui a gagné le plus de questions, tous les ex æquo compris */
      champions: { ids: string[]; names: string; count: number } | null;
    };

/** État d'une soirée tel qu'envoyé aux navigateurs */
export interface RoomView {
  code: string;
  /** Numéro de la dernière modification : l'appareil le renvoie pour attendre la suivante */
  rev: number;
  slide: number;
  slideCount: number;
  players: Player[];
  screen: Screen;
  /** La personne qui demande, si elle a rejoint la partie */
  me: (Player & { vote: string | null }) | null;
}
