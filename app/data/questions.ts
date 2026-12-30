import type { Question } from "../types";

/**
 * Les questions, dans l'ordre de la soirée. C'est le fichier à modifier pour personnaliser le jeu.
 *
 * Dans les blagues, {nom} devient le prénom élu, ou tous les prénoms à égalité (« Alice et Bob »).
 * Pour que la phrase marche avec tout le monde :
 * - pas de « de {nom} » ni « que {nom} » (« de Alice » serait faux) ;
 * - pas d'accord au masculin ou au féminin ;
 * - ce qui change au pluriel s'écrit {singulier|pluriel} : « {nom} {dort|dorment} », « {son|leur} téléphone ».
 *
 * Un prix de 19 caractères ou moins tient sur une ligne au palmarès.
 */
export const questions: Question[] = [
  {
    id: "retard",
    text: "Qui est le plus susceptible d'arriver en retard à son propre mariage ?",
    prize: "Prix du retard",
    remarks: [
      "{nom} {voulait|voulaient} contester ce résultat, mais {arrivera|arriveront} après la fin du vote.",
      "On donne toujours rendez-vous à {nom} une heure plus tôt. Ça ne suffit toujours pas.",
    ],
  },
  {
    id: "naif",
    text: "Qui est le plus naïf ?",
    prize: "Prix du pigeon",
    remarks: [
      "Le mot « naïf » a été retiré du dictionnaire. {nom} {vérifie|vérifient} en ce moment même.",
      "Bravo ! {nom} {a|ont} encore gagné un iPhone. Il manque juste le numéro de carte bleue.",
    ],
  },
  {
    id: "minuit",
    text: "Qui est le plus susceptible de s'endormir avant minuit ?",
    prize: "Prix de la sieste",
    remarks: [
      "{nom} {fêtera|fêteront} la nouvelle année demain matin, au petit-déjeuner.",
      "Parlez moins fort : {nom} {essaie|essaient} de dormir.",
    ],
  },
  {
    id: "telephone",
    text: "Qui est le plus accro à son téléphone ?",
    prize: "Prix de l'écran",
    remarks: [
      "Pour ce vote, {nom} {avait|avaient} un avantage : le téléphone était déjà dans {sa|leur} main.",
      "{nom} {a|ont} 4 % de batterie et {commence|commencent} à transpirer.",
    ],
  },
  {
    id: "agent",
    text: "Qui est le plus suspect de mener une double vie ?",
    prize: "Prix du mardi soir",
    remarks: [
      "Personne ne sait ce que {fait|font} {nom} le mardi soir. Personne n'ose demander.",
      "« Je sors les poubelles. » {nom}, avant de disparaître quarante minutes.",
    ],
  },
  {
    id: "karaoke",
    text: "Qui est le plus dangereux avec un micro de karaoké ?",
    prize: "Prix du karaoké",
    remarks: [
      "{nom} {chante|chantent} avec le cœur. Dommage, on écoute avec les oreilles.",
      "Cachez le micro. {nom} {a|ont} déjà choisi {ses|leurs} douze prochaines chansons.",
    ],
  },
  {
    id: "pates",
    text: "Qui est le plus capable de rater des pâtes ?",
    prize: "Prix du pompier",
    remarks: [
      "{nom} {a|ont} déjà réussi à faire brûler de l'eau.",
      "La recette préférée de la maison, chez {nom} : commander.",
    ],
  },
  {
    id: "oie",
    text: "Qui est le premier à perdre une bagarre contre une oie ?",
    prize: "Prix de l'oie",
    remarks: [
      "{nom} {dira|diront} que les oies étaient plusieurs. Il y en avait une.",
      "L'oie est partante pour une revanche. {nom}, non.",
    ],
  },
  {
    id: "horreur",
    text: "Qui est le premier à mourir dans un film d'horreur ?",
    prize: "Prix du générique",
    remarks: [
      "Un bruit à la cave ? {nom} {descend|descendent} voir, en chaussettes et sans lampe.",
      "{nom} {propose|proposent} de se séparer pour aller plus vite. Générique.",
    ],
  },
  {
    id: "serveur",
    text: "Qui est le premier à répondre « vous aussi » quand le serveur dit bon appétit ?",
    prize: "Prix du bon appétit",
    remarks: [
      "{nom} y {repensera|repenseront} cette nuit, à 3 h, en fixant le plafond.",
      "« Bon vol ! » « Vous aussi ! » {nom}, à l'aéroport, à chaque fois.",
    ],
  },
  {
    id: "bbl",
    text: "Qui a le plus gros BBL ?",
    prize: "Prix du BBL",
    remarks: [
      "Au cinéma, {nom} {n'a|n'ont} jamais eu besoin de rehausseur.",
      "{nom} {nie|nient} en bloc. Le canapé, lui, ne s'en est pas remis.",
    ],
  },
  {
    id: "epee",
    text: "Qui est le plus susceptible d'acheter une épée à 3 h du matin ?",
    prize: "Prix de l'épée",
    remarks: [
      "{nom} {n'avait|n'avaient} pas besoin d'une épée, mais la livraison était gratuite.",
      "Le colis arrive mardi. {nom} {n'a|n'ont} prévenu personne.",
    ],
  },
  {
    id: "resolutions",
    text: "Qui est le moins crédible avec ses bonnes résolutions ?",
    prize: "Prix du 2 janvier",
    remarks: [
      "{nom} {a|ont} tenu {ses|leurs} résolutions jusqu'au dessert.",
      "« Cette année, c'est la bonne. » {nom}, chaque année.",
    ],
  },
  {
    id: "extraterrestre",
    text: "Qui est le plus probablement un extraterrestre mal déguisé ?",
    prize: "Prix de l'alien",
    remarks: [
      "{nom} {a|ont} ri avec une seconde de retard. On a tout vu.",
      "{nom} {étudie|étudient} les humains depuis des années, et ne {comprend|comprennent} toujours pas les lundis.",
    ],
  },
  {
    id: "messages",
    text: "Qui est le plus lent pour répondre à un message ?",
    prize: "Prix du message vu",
    remarks: [
      "{nom} {répondra|répondront} à cette accusation sous trois à cinq jours ouvrés.",
      "« Oups, je viens de voir ton message. » {nom}, en mars, pour vos vœux de janvier.",
    ],
  },
  {
    id: "secte",
    text: "Qui est le plus capable de rejoindre une secte pour le goûter ?",
    prize: "Prix du goûter",
    remarks: [
      "{nom} {a|ont} signé sans lire. Il y avait des cookies.",
      "Trois réunions plus tard, {nom} {dirige|dirigent} le groupe et le budget gâteaux.",
    ],
  },
  {
    id: "gps",
    text: "Qui est le plus doué pour se perdre avec un GPS ?",
    prize: "Prix du demi-tour",
    remarks: [
      "« Faites demi-tour dès que possible. » {nom} {entend|entendent} cette phrase plus souvent que {son|leur} prénom.",
      "{nom} {connaît|connaissent} un raccourci. Prévoyez deux heures de plus.",
    ],
  },
  {
    id: "raclette",
    text: "Qui est le plus fidèle à la raclette ce soir ?",
    prize: "Prix du poêlon",
    remarks: [
      "Pour {nom}, ce n'est pas une soirée avec une raclette. C'est une raclette avec une soirée.",
      "Il restait du fromage, et puis {nom} {a|ont} eu un petit creux.",
    ],
  },
  {
    id: "plantes",
    text: "Qui est le plus bavard avec ses plantes vertes ?",
    prize: "Prix du ficus",
    remarks: [
      "Le ficus sait tout. {nom} lui {fait|font} confiance.",
      "{nom} {prend|prennent} des nouvelles du cactus avant celles de {ses|leurs} amis.",
    ],
  },
  {
    id: "perdant",
    text: "Qui est le plus mauvais perdant aux jeux de société ?",
    prize: "Prix du Monopoly",
    remarks: [
      "{nom} {demande|demandent} un nouveau décompte des voix. Demande refusée.",
      "Écartez le Monopoly. {nom} {n'a|n'ont} toujours pas digéré la dernière partie.",
    ],
  },
  {
    id: "histoire",
    text: "Qui est le plus susceptible de raconter la même histoire trois fois ce soir ?",
    prize: "Prix du rabâchage",
    remarks: [
      "{nom} {va|vont} nous expliquer pourquoi. On connaît déjà la fin.",
      "Ça rappelle une histoire à {nom}. Faites semblant de la découvrir.",
    ],
  },
];
