export const site = {
  name: "C'est qui ?",
  /** Dernière slide */
  ending: "Le podium",
} as const;

/** Durées au choix avant qu'une photo soit nette, en secondes ; celle du milieu est proposée d'office */
export const DURATIONS = [20, 30, 45] as const;

/** Après une mauvaise réponse, secondes pendant lesquelles la personne ne peut pas rebuzzer. Les autres, si. */
export const WAIT = 3;
