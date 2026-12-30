import { cookies } from "next/headers";
import { ALBUM_COOKIE, body, respond } from "../../../lib/api";
import { openAlbum } from "../../../lib/album-serveur";

/** Ouvre l'album avec son mot de passe : ce navigateur n'aura plus à le donner pendant un mois */
export const POST = (request: Request) =>
  respond(async () => {
    const key = await openAlbum((await body(request)).password);
    (await cookies()).set(ALBUM_COOKIE, key, { httpOnly: true, sameSite: "strict", secure: Boolean(process.env.VERCEL), path: "/cest-qui/api/album", maxAge: 30 * 24 * 60 * 60 });
  });
