import type { Player } from "../../types";

export type { Cliche, Fond, Player, ScrapName, Scotch } from "../../types";

/** Une photo à deviner. L'image elle-même reste sur l'ordinateur qui présente (lib/album.ts). */
export interface Carte {
  id: string;
  /** La réponse */
  name: string;
}

/** Une photo dans l'album. Seuls l'identifiant et le nom partent au serveur. */
export interface CarteAlbum extends Carte {
  /** Pour une vidéo : l'instant de l'image à deviner, en secondes */
  at?: number;
}

/** Ce que le serveur dit de l'album en ligne */
export type AlbumView =
  /** Pas réglé : l'album reste dans ce navigateur. `missing` : ce qui manque, si le site est en ligne */
  | { status: "local"; missing: string[] }
  /** Il faut le mot de passe */
  | { status: "locked" }
  | { status: "open"; cards: CarteAlbum[] };

export interface Score extends Player {
  /** Un par photo trouvée */
  points: number;
  /** Place au classement ; les ex æquo partagent la même */
  rank: number;
}

/** Temps de jeu d'une photo : `base` ms déjà écoulées, plus le temps passé depuis `since` (heure du serveur ; null : en pause) */
export interface Clock {
  base: number;
  since: number | null;
}

/** Ce que montre la slide en cours, à l'écran comme sur les téléphones */
export type Screen =
  | { kind: "lobby" }
  /** Pendant la recherche, le nom à trouver ne circule pas */
  | {
      kind: "photo";
      number: number;
      total: number;
      photo: string;
      /** L'essai en cours : change à chaque mauvaise réponse, ce qui rouvre le buzzer */
      turn: string;
      clock: Clock;
      /** La personne qui a buzzé, tant que sa réponse n'est pas jugée */
      buzz: Player | null;
      /** Nombre de mauvaises réponses, et la dernière personne à s'être trompée (son identifiant) */
      misses: number;
      missed: string | null;
    }
  | {
      kind: "reveal";
      number: number;
      total: number;
      photo: string;
      /** La réponse */
      name: string;
      winner: Player | null;
      /** Où en était la photo quand on l'a reconnue, de 0 (gros carrés) à 1 (nette) : choisit la blague */
      progress: number;
      /** Nombre de mauvaises réponses */
      misses: number;
      standings: Score[];
    }
  | { kind: "final"; standings: Score[] };

/** Ce que chaque téléphone sait en plus sur la personne qui le tient */
interface Mine {
  points: number;
  /** Heure du serveur à laquelle son buzzer se débloque après une mauvaise réponse ; 0 si elle ne s'est pas trompée */
  blockedUntil: number;
}

/** État d'une partie tel qu'envoyé aux navigateurs */
export interface RoomView {
  code: string;
  /** Numéro de la dernière modification : l'appareil le renvoie pour attendre la suivante */
  rev: number;
  /** Heure du serveur à l'envoi : chaque écran y accorde sa montre */
  now: number;
  slide: number;
  slideCount: number;
  /** Secondes avant que la photo soit nette */
  duration: number;
  players: Player[];
  screen: Screen;
  /** La personne qui demande, si elle a rejoint la partie */
  me: (Player & Mine) | null;
}
