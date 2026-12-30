import type { Cliche, Collage } from "../types";

/**
 * Les images de chaque question (clé = identifiant de la question dans questions.ts), de l'accueil et du palmarès.
 * « forme » choisit la mise en page (voir formes.ts) ; les images, animées ou non, sont dans public/scrap.
 * Légendes : 26 caractères maximum, 18 sous un petit polaroid.
 */
export const collages: Record<string, Collage> = {
  accueil: {
    fond: "cerise",
    scotch: "etoiles",
    forme: "seul",
    images: [{ src: "leon", legende: "bienvenue beauté ❤️" }],
    resultat: { src: "leon", cadre: "polaroid" },
  },
  retard: {
    fond: "ciel",
    scotch: "losanges",
    forme: "affiche",
    images: [{ src: "chill", legende: "tranquille, on est larges" }],
    resultat: { src: "bean", legende: "les invités", cadre: "photo" },
  },
  naif: {
    fond: "peche",
    scotch: "etoiles",
    forme: "radio",
    images: [
      { src: "bonbonne", legende: "il paraît que ça hydrate" },
      { src: "radio", legende: "le cerveau est bien là" },
    ],
    resultat: { src: "noeud", legende: "nous, au dépouillement", cadre: "polaroid" },
  },
  minuit: {
    fond: "lilas",
    scotch: "bleu",
    forme: "polaroid",
    images: [{ src: "luigi", legende: "22h30, je tiens" }, { src: "bonnet" }],
    resultat: { src: "shaq", legende: "pendant le décompte", cadre: "polaroid" },
  },
  telephone: {
    fond: "beurre",
    scotch: "feuilles",
    forme: "bande",
    images: [
      { src: "patrick", legende: "encore 5 min" },
      { src: "blob", legende: "3h du matin" },
      { src: "pleurs", legende: "4 % de batterie" },
    ],
    resultat: { src: "choquee", legende: "9h12 par jour ?!", cadre: "polaroid" },
  },
  agent: {
    fond: "sauge",
    scotch: "vert",
    forme: "moitie",
    images: [
      { src: "perry", legende: "devant les amis" },
      { src: "perryagent", legende: "le mardi soir" },
    ],
    resultat: { src: "pigeon", legende: "t'as rien vu, ok ?", cadre: "photo" },
  },
  karaoke: {
    fond: "rose",
    scotch: "rayures",
    forme: "vrac",
    images: [
      { src: "monstre", legende: "le refrain" },
      { src: "bob", legende: "la note aiguë" },
    ],
    resultat: { src: "ange", legende: "le micro est rangé", cadre: "photo" },
  },
  pates: {
    fond: "peche",
    scotch: "feuilles",
    forme: "assiette",
    images: [{ src: "feupates", legende: "cuisson : al dente" }, { src: "etchebest" }],
    resultat: { src: "speed", legende: "sans eau ?!", cadre: "rond" },
  },
  oie: {
    fond: "ciel",
    scotch: "bleu",
    forme: "champ",
    images: [
      { src: "oiedanse", legende: "elle s'échauffe" },
      { src: "oiecourt", legende: "trop tard" },
    ],
    resultat: { src: "oieparking", legende: "c'est elle qui a commencé", cadre: "photo" },
  },
  horreur: {
    fond: "lilas",
    scotch: "bleu",
    forme: "affiche",
    images: [{ src: "emoji", legende: "derrière toi", cadrage: "4% 50%" }],
    resultat: { src: "barbu", legende: "c'était quoi, ce bruit ?", cadre: "photo" },
  },
  serveur: {
    fond: "beurre",
    scotch: "feuilles",
    forme: "dialogue",
    images: [
      { src: "singe", legende: "merci, vous aussi" },
      { src: "serveur", legende: "bon appétit !" },
    ],
    resultat: { src: "buisson", legende: "bon, ben, salut", cadre: "photo" },
  },
  bbl: {
    fond: "rose",
    scotch: "rayures",
    forme: "bulle",
    images: [
      { src: "krabs", legende: "payé en 12 fois sans frais" },
      { src: "carlo", legende: "prête pour le réveillon" },
    ],
    resultat: { src: "bouchebee", legende: "deux chaises, vraiment ?!", cadre: "polaroid" },
  },
  epee: {
    fond: "peche",
    scotch: "losanges",
    forme: "ordinateur",
    images: [
      { src: "fry", legende: "Panier : 1 épée" },
      { src: "kirby", legende: "c'est pour la déco" },
    ],
    resultat: { src: "squelette", legende: "lundi matin, au bureau", cadre: "photo" },
  },
  resolutions: {
    fond: "sauge",
    scotch: "vert",
    forme: "duo",
    images: [
      { src: "licorne", legende: "1er janvier" },
      { src: "plankton", legende: "3 janvier, à la salle" },
    ],
    resultat: { src: "licorne", legende: "promis, c'est la bonne", cadre: "rond" },
  },
  extraterrestre: {
    fond: "rose",
    scotch: "rayures",
    forme: "danse",
    images: [{ src: "howard" }, { src: "roger", legende: "bonjour, humains" }],
    resultat: { src: "chatvert", legende: "je viens en paix", cadre: "polaroid" },
  },
  messages: {
    fond: "ciel",
    scotch: "losanges",
    forme: "pancarte",
    images: [{ src: "marge" }, { src: "appel" }],
    resultat: { src: "porc", legende: "12 appels manqués", cadre: "polaroid" },
  },
  secte: {
    fond: "lilas",
    scotch: "bleu",
    forme: "bandeau",
    images: [{ src: "trone", legende: "notre gourou" }, { src: "cookie", legende: "c'est moi, le goûter" }],
    resultat: { src: "macaron", legende: "où est-ce que je signe ?", cadre: "polaroid" },
  },
  gps: {
    fond: "sauge",
    scotch: "vert",
    forme: "telephone",
    images: [
      { src: "plan", legende: "vous êtes arrivé" },
      { src: "sonic", legende: "je connais un raccourci" },
    ],
    resultat: { src: "travolta", legende: "c'était pourtant là", cadre: "rond" },
  },
  raclette: {
    fond: "beurre",
    scotch: "etoiles",
    forme: "geant",
    images: [{ src: "raclette" }, { src: "chat", legende: "y a encore du fromage ?" }],
    resultat: { src: "nick", legende: "j'ai rien pris", cadre: "polaroid" },
  },
  plantes: {
    fond: "ciel",
    scotch: "feuilles",
    forme: "mosaique",
    images: [
      { src: "plantes", legende: "alors, cette journée ?" },
      { src: "groot", legende: "il écoute, lui" },
      { src: "ficus", legende: "leg day validé" },
    ],
    resultat: { src: "arbre", legende: "il a tout vu", cadre: "photo" },
  },
  perdant: {
    fond: "rose",
    scotch: "rayures",
    forme: "affiche",
    images: [{ src: "squid", legende: "on recompte !", cadrage: "14% 50%" }],
    resultat: { src: "monopoly", legende: "c'est qu'un jeu, hein", cadre: "photo" },
  },
  histoire: {
    fond: "peche",
    scotch: "losanges",
    forme: "dessin",
    images: [
      { src: "calin", legende: "attends, écoute" },
      { src: "roblox", legende: "tu l'as déjà dit" },
    ],
    resultat: { src: "mur", legende: "et là, tu sais pas quoi…", cadre: "polaroid" },
  },
  final: {
    fond: "cerise",
    scotch: "etoiles",
    forme: "cinema",
    images: [
      { src: "jeff" },
      { src: "gatsby", legende: "santé !" },
    ],
    resultat: { src: "gatsby", cadre: "polaroid" },
  },
};

/** À la fin, seulement sur le téléphone de qui a gagné le plus de questions */
export const trophee: Cliche = { src: "trophee", legende: "tu l'as bien mérité" };

/** Une question ajoutée sans collage prend celui de la dernière */
export const collageOf = (id: string): Collage => collages[id] ?? collages.histoire;
