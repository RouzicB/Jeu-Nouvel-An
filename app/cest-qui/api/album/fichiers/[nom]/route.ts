import { albumKey, respond } from "../../../../lib/api";
import { fileUrl } from "../../../../lib/album-serveur";

/** Un lien temporaire vers un fichier de l'album */
export const GET = (_request: Request, { params }: { params: Promise<{ nom: string }> }) => respond(async () => fileUrl(await albumKey(), (await params).nom));
