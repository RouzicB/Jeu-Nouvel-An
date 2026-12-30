import { albumKey, body, respond } from "../../../lib/api";
import { checkSpace, signUpload } from "../../../lib/album-serveur";

/** « ?octets=… » : la vidéo tient-elle dans la place qui reste ? */
export const GET = (request: Request) => respond(async () => checkSpace(await albumKey(), Number(new URL(request.url).searchParams.get("octets") ?? NaN)));

/** Donne au navigateur un lien pour envoyer un fichier directement à Vercel Blob */
export const POST = (request: Request) => respond(async () => signUpload(await albumKey(), await body(request), request));
