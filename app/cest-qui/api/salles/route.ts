import { body, respond } from "../../lib/api";
import { createRoom } from "../../lib/room";

/** Crée une partie avec les noms à deviner : renvoie son code et la clé de la personne qui présente */
export const POST = (request: Request) =>
  respond(async () => {
    const { photos, duration } = await body(request);
    return createRoom(photos, duration);
  });
