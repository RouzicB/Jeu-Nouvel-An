import { body, codeOf, respond, type RoomContext } from "../../../lib/api";
import { getView, setSlide } from "../../../lib/room";

/** État de la soirée, relu en boucle par l'écran et les téléphones */
export const GET = (request: Request, context: RoomContext) =>
  respond(async () => getView(await codeOf(context), request.headers.get("x-joueur")));

/** Change de slide (écran qui présente) */
export const PATCH = (request: Request, context: RoomContext) =>
  respond(async () => setSlide(await codeOf(context), request.headers.get("x-regie"), (await body(request)).slide));
