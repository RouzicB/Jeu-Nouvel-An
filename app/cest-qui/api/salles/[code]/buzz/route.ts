import { body, codeOf, respond, type RoomContext } from "../../../../lib/api";
import { buzz } from "../../../../lib/room";

/** Buzzer : seul le premier arrivé prend la parole */
export const POST = (request: Request, context: RoomContext) =>
  respond(async () => buzz(await codeOf(context), request.headers.get("x-joueur"), (await body(request)).turn));
