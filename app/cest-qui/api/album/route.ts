import { albumKey, body, respond } from "../../lib/api";
import { clearAlbum, getAlbum, orderCards } from "../../lib/album-serveur";

/** L'album en ligne : la liste, ou ce qui empêche de la voir */
export const GET = () => respond(async () => getAlbum(await albumKey()));

/** Change l'ordre */
export const PATCH = (request: Request) => respond(async () => orderCards(await albumKey(), (await body(request)).order));

/** Retire tout, fichiers compris */
export const DELETE = () => respond(async () => clearAlbum(await albumKey()));
