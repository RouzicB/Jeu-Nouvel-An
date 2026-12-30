import { RoomError } from "./room";

/** Exécute une action de jeu et la répond en JSON ; un refus attendu garde son message, le reste est journalisé */
export async function respond(action: () => Promise<unknown>): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await action(), { headers });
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

export type RoomContext = { params: Promise<{ code: string }> };
export const codeOf = async ({ params }: RoomContext) => (await params).code.toUpperCase();
