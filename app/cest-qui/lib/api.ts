import { cookies } from "next/headers";
import { RoomError } from "./room";

/** Exécute une action de jeu et la répond en JSON ; un refus attendu garde son message, le reste est journalisé */
export async function respond(action: () => Promise<unknown>): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  try {
    // Une action qui n'a rien à dire répond quand même du JSON
    return Response.json((await action()) ?? {}, { headers });
  } catch (error) {
    if (error instanceof RoomError) return Response.json({ error: error.message }, { status: error.status, headers });
    console.error(error);
    return Response.json({ error: "Le serveur a un petit souci. Réessaie." }, { status: 500, headers });
  }
}

/** Corps JSON de la requête, ou objet vide s'il est illisible */
export async function body(request: Request): Promise<Record<string, unknown>> {
  const data: unknown = await request.json().catch(() => null);
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

/** Donné à qui connaît le mot de passe de l'album en ligne (lib/album-serveur.ts) */
export const ALBUM_COOKIE = "cestqui-cle";
export const albumKey = async () => (await cookies()).get(ALBUM_COOKIE)?.value;

export type RoomContext = { params: Promise<{ code: string }> };
export const codeOf = async ({ params }: RoomContext) => (await params).code.toUpperCase();
