import { body, codeOf, respond, type RoomContext } from "../../../lib/api";
import { getView, setSlide } from "../../../lib/room";

/** État de la partie. Avec « ?depuis=12 », la réponse attend la modification suivante si l'appareil en est déjà à la 12. */
export const GET = (request: Request, context: RoomContext) =>
  respond(async () => {
    const since = new URL(request.url).searchParams.get("depuis");
    return getView(await codeOf(context), request.headers.get("x-joueur"), since === null ? undefined : Number(since), request.signal);
  });

/** Change de slide (écran qui présente) */
export const PATCH = (request: Request, context: RoomContext) =>
  respond(async () => setSlide(await codeOf(context), request.headers.get("x-regie"), (await body(request)).slide));
