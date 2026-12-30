import { body, codeOf, respond, type RoomContext } from "../../../../lib/api";
import { judge, reconsider } from "../../../../lib/room";

/** Dire si la réponse donnée à voix haute est juste (écran qui présente) */
export const POST = (request: Request, context: RoomContext) =>
  respond(async () => {
    const { turn, right } = await body(request);
    return judge(await codeOf(context), request.headers.get("x-regie"), turn, right);
  });

/** Annuler le dernier « faux » */
export const DELETE = (request: Request, context: RoomContext) =>
  respond(async () => reconsider(await codeOf(context), request.headers.get("x-regie"), (await body(request)).turn));
