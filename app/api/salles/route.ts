import { respond } from "../../lib/api";
import { createRoom } from "../../lib/room";

/** Crée une soirée : renvoie son code et la clé de la personne qui présente */
export const POST = () => respond(createRoom);
