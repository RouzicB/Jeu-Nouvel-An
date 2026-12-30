/** Les commentaires de la réponse, selon la façon dont la photo a été trouvée. Un seul est tiré par photo. */
export const remarks = {
  /** Trouvée dans les premiers carrés (le premier cinquième du temps) */
  flash: [
    "Avec une poignée de carrés. On appelle ça un don.",
    "Personne ne reconnaît quelqu'un aussi vite. C'est louche.",
    "On dirait que cette photo est déjà en fond d'écran.",
  ],
  /** Trouvée en route */
  found: [
    "Propre, net, contrairement à la photo.",
    "L'ophtalmo peut attendre.",
    "Les autres l'avaient « sur le bout de la langue ».",
    "Bien vu. Au sens propre.",
  ],
  /** Trouvée une fois presque nette (le dernier cinquième) */
  late: [
    "Il était temps, on voyait déjà les pores de la peau.",
    "Mieux vaut tard que flou.",
    "À ce stade, c'était de la lecture.",
  ],
  /** Personne n'a trouvé, sans essayer */
  nobody: [
    "Zéro buzz. Les téléphones marchent, pourtant.",
    "Cette personne sera ravie de l'apprendre.",
    "Tout le monde savait, évidemment. Après coup.",
  ],
  /** Personne n'a trouvé, malgré des essais */
  missed: [
    "Des réponses, il y en a eu. Des bonnes, non.",
    "Beaucoup d'assurance, très peu de résultats.",
    "On va dire que c'était un piège.",
  ],
} as const;
