import type { Question } from "../types";

/**
 * Les questions, dans l'ordre de la soirée. C'est le fichier à modifier pour personnaliser le jeu.
 *
 * Dans les blagues, {nom} devient le prénom élu. Pour que la phrase marche avec tout le monde :
 * - pas de « de {nom} » ni « que {nom} » (« de Alice » serait faux) ;
 * - pas d'accord au masculin ou au féminin.
 *
 * Un prix de 19 caractères ou moins tient sur une ligne au palmarès.
 */
export const questions: Question[] = [
  {
    id: "retard",
    text: "Qui est le plus susceptible d'arriver en retard à son propre mariage ?",
    prize: "Prix du retard",
    remarks: [
      "{nom} voulait contester ce résultat, mais arrivera après la fin du vote.",
      "On donne toujours rendez-vous à {nom} une heure plus tôt. Ça ne suffit toujours pas.",
    ],
  },
  {
    id: "ratons",
    text: "Qui est le plus susceptible d'être trois ratons laveurs dans un manteau ?",
    prize: "Prix du manteau",
    remarks: [
      "{nom} nie en bloc. Les trois.",
      "On n'a jamais vu {nom} sans manteau. Coïncidence ?",
    ],
  },
  {
    id: "minuit",
    text: "Qui est le plus susceptible de s'endormir avant minuit ?",
    prize: "Prix de la sieste",
    remarks: [
      "{nom} fêtera la nouvelle année demain matin, au petit-déjeuner.",
      "Parlez moins fort : {nom} essaie de dormir.",
    ],
  },
  {
    id: "telephone",
    text: "Qui est le plus accro à son téléphone ?",
    prize: "Prix de l'écran",
    remarks: [
      "Pour ce vote, {nom} avait un avantage : le téléphone était déjà dans sa main.",
      "{nom} a 4 % de batterie et commence à transpirer.",
    ],
  },
  {
    id: "agent",
    text: "Qui est le plus suspect de mener une double vie ?",
    prize: "Prix du mardi soir",
    remarks: [
      "Personne ne sait ce que fait {nom} le mardi soir. Personne n'ose demander.",
      "« Je sors les poubelles. » {nom}, avant de disparaître quarante minutes.",
    ],
  },
  {
    id: "karaoke",
    text: "Qui est le plus dangereux avec un micro de karaoké ?",
    prize: "Prix du karaoké",
    remarks: [
      "{nom} chante avec le cœur. Dommage, on écoute avec les oreilles.",
      "Cachez le micro. {nom} a déjà choisi ses douze prochaines chansons.",
    ],
  },
  {
    id: "pates",
    text: "Qui est le plus capable de rater des pâtes ?",
    prize: "Prix du pompier",
    remarks: [
      "{nom} a déjà réussi à faire brûler de l'eau.",
      "La recette préférée de la maison, chez {nom} : commander.",
    ],
  },
  {
    id: "oie",
    text: "Qui est le premier à perdre une bagarre contre une oie ?",
    prize: "Prix de l'oie",
    remarks: [
      "{nom} dira que les oies étaient plusieurs. Il y en avait une.",
      "L'oie est partante pour une revanche. {nom}, non.",
    ],
  },
  {
    id: "horreur",
    text: "Qui est le premier à mourir dans un film d'horreur ?",
    prize: "Prix du générique",
    remarks: [
      "Un bruit à la cave ? {nom} descend voir, en chaussettes et sans lampe.",
      "{nom} propose de se séparer pour aller plus vite. Générique.",
    ],
  },
  {
    id: "serveur",
    text: "Qui est le premier à répondre « vous aussi » quand le serveur dit bon appétit ?",
    prize: "Prix du bon appétit",
    remarks: [
      "{nom} y repensera cette nuit, à 3 h, en fixant le plafond.",
      "« Bon vol ! » « Vous aussi ! » {nom}, à l'aéroport, à chaque fois.",
    ],
  },
  {
    id: "epee",
    text: "Qui est le plus susceptible d'acheter une épée à 3 h du matin ?",
    prize: "Prix de l'épée",
    remarks: [
      "{nom} n'avait pas besoin d'une épée, mais la livraison était gratuite.",
      "Le colis arrive mardi. {nom} n'a prévenu personne.",
    ],
  },
  {
    id: "resolutions",
    text: "Qui est le moins crédible avec ses bonnes résolutions ?",
    prize: "Prix du 2 janvier",
    remarks: [
      "{nom} a tenu ses résolutions jusqu'au dessert.",
      "« Cette année, c'est la bonne. » {nom}, chaque année.",
    ],
  },
  {
    id: "extraterrestre",
    text: "Qui est le plus probablement un extraterrestre mal déguisé ?",
    prize: "Prix de l'alien",
    remarks: [
      "{nom} a ri avec une seconde de retard. On a tout vu.",
      "{nom} étudie les humains depuis des années, et ne comprend toujours pas les lundis.",
    ],
  },
  {
    id: "messages",
    text: "Qui est le plus lent pour répondre à un message ?",
    prize: "Prix du message vu",
    remarks: [
      "{nom} répondra à cette accusation sous trois à cinq jours ouvrés.",
      "« Oups, je viens de voir ton message. » {nom}, en mars, pour vos vœux de janvier.",
    ],
  },
  {
    id: "secte",
    text: "Qui est le plus capable de rejoindre une secte pour le goûter ?",
    prize: "Prix du goûter",
    remarks: [
      "{nom} a signé sans lire. Il y avait des cookies.",
      "Trois réunions plus tard, {nom} dirige le groupe et le budget gâteaux.",
    ],
  },
  {
    id: "gps",
    text: "Qui est le plus doué pour se perdre avec un GPS ?",
    prize: "Prix du demi-tour",
    remarks: [
      "« Faites demi-tour dès que possible. » {nom} entend cette phrase plus souvent que son prénom.",
      "{nom} connaît un raccourci. Prévoyez deux heures de plus.",
    ],
  },
  {
    id: "raclette",
    text: "Qui est le plus fidèle à la raclette ce soir ?",
    prize: "Prix du poêlon",
    remarks: [
      "{nom} n'est pas à une soirée avec une raclette. {nom} est à une raclette avec une soirée.",
      "Il restait du fromage, et puis {nom} a eu un petit creux.",
    ],
  },
  {
    id: "plantes",
    text: "Qui est le plus bavard avec ses plantes vertes ?",
    prize: "Prix du ficus",
    remarks: [
      "Le ficus sait tout. {nom} lui fait confiance.",
      "{nom} prend des nouvelles du cactus avant celles de ses amis.",
    ],
  },
  {
    id: "perdant",
    text: "Qui est le plus mauvais perdant aux jeux de société ?",
    prize: "Prix du Monopoly",
    remarks: [
      "{nom} demande un nouveau décompte des voix. Demande refusée.",
      "Écartez le Monopoly. {nom} n'a toujours pas digéré la dernière partie.",
    ],
  },
  {
    id: "histoire",
    text: "Qui est le plus susceptible de raconter la même histoire trois fois ce soir ?",
    prize: "Prix du rabâchage",
    remarks: [
      "{nom} va nous expliquer pourquoi. On connaît déjà la fin.",
      "Ça rappelle une histoire à {nom}. Faites semblant de la découvrir.",
    ],
  },
];
