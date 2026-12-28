import { body, codeOf, respond, type RoomContext } from "../../../../lib/api";
import { vote } from "../../../../lib/room";

/** Voter, ou changer d'avis tant que la question est à l'écran */
export const POST = (request: Request, context: RoomContext) =>
  respond(async () => vote(await codeOf(context), request.headers.get("x-joueur"), (await body(request)).target));
