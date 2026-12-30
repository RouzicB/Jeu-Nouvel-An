import { body, codeOf, respond, type RoomContext } from "../../../../lib/api";
import { join, kick } from "../../../../lib/room";

/** Rejoindre avec un prénom, et si on veut une photo ou un émoji */
export const POST = (request: Request, context: RoomContext) =>
  respond(async () => {
    const { name, avatar } = await body(request);
    return join(await codeOf(context), name, avatar);
  });

/** Retirer quelqu'un (écran qui présente) */
export const DELETE = (request: Request, context: RoomContext) =>
  respond(async () => kick(await codeOf(context), request.headers.get("x-regie"), (await body(request)).id));
