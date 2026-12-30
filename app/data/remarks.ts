/** Commentaires communs à toutes les questions, selon la tournure du vote */
export const situations = {
  /** Personne n'a voté */
  empty: [
    "Zéro vote. Soit vous êtes trop gentils, soit le Wi-Fi est au bar.",
    "Personne n'ose répondre. On sait tous à qui vous pensez.",
  ],
  /** Égalité en tête : s'ajoute sous la blague de la question, qui cite tous les ex æquo */
  tie: [
    "Égalité parfaite. On peut départager ça au bras de fer.",
    "Égalité : même score, même problème.",
    "Égalité. Bravo pour ce travail d'équipe.",
  ],
  /** Toutes les voix pour la même personne (au moins trois votes) */
  unanimous: ["Unanimité. Même pas un petit doute.", "100 % des voix. Même les amis proches ont parlé."],
  /** Une seule voix d'écart avec la deuxième place */
  close: ["Une seule voix d'écart : quelqu'un a eu très chaud.", "Ça s'est joué à une voix. Merci à la personne qui a trahi."],
  /** Quelqu'un a voté pour soi (sans dire qui) */
  self: [
    "Quelqu'un a voté pour soi. On ne dira pas qui, mais on respecte.",
    "Un vote pour soi-même a été repéré. L'honnêteté, ça se salue.",
  ],
} as const;
