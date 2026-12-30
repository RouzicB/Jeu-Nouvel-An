import { albumKey, body, respond } from "../../../../lib/api";
import { removeCard, renameCard, saveCard } from "../../../../lib/album-serveur";

type Context = { params: Promise<{ id: string }> };

/** Ajoute une photo dont les fichiers sont arrivés, ou change l'image à deviner d'une vidéo */
export const PUT = (request: Request, { params }: Context) => respond(async () => saveCard(await albumKey(), (await params).id, await body(request)));

/** Change le nom */
export const PATCH = (request: Request, { params }: Context) => respond(async () => renameCard(await albumKey(), (await params).id, (await body(request)).name));

/** Retire la photo et ses fichiers */
export const DELETE = (_request: Request, { params }: Context) => respond(async () => removeCard(await albumKey(), (await params).id));
