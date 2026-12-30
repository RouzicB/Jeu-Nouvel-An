import { photoOf } from "../../../../../../lib/room";

/** La photo de profil d'une personne. Elle ne change jamais : chaque appareil ne la demande qu'une fois. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string; id: string }> }) {
  const { code, id } = await params;
  const jpeg = await photoOf(code.toUpperCase(), id);
  if (!jpeg) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(Buffer.from(jpeg, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
