import { body, codeOf, respond, type RoomContext } from "../../../../lib/api";
import { join, kick } from "../../../../lib/room";

/** Rejoindre avec un simple prénom */
export const POST = (request: Request, context: RoomContext) =>
  respond(async () => join(await codeOf(context), (await body(request)).name));

/** Retirer quelqu'un (écran qui présente) */
export const DELETE = (request: Request, context: RoomContext) =>
  respond(async () => kick(await codeOf(context), request.headers.get("x-regie"), (await body(request)).id));
