import type { CarteAlbum } from "../types";

/**
 * Noms des fichiers de l'album en ligne, les mêmes pour le navigateur et le serveur.
 * L'image choisie dans une vidéo porte son instant : en choisir une autre donne un autre fichier, jamais une vieille copie.
 */
export const imageFile = ({ id, at }: Pick<CarteAlbum, "id" | "at">) => (at === undefined ? `${id}.jpg` : `${id}-${Math.round(at * 1000)}.jpg`);
export const videoFile = (id: string) => `${id}-video`;

export const isVideoFile = (name: string) => /^[a-z0-9]{1,20}-video$/.test(name);
export const isImageFile = (name: string) => /^[a-z0-9]{1,20}(-\d{1,9})?\.jpg$/.test(name);
