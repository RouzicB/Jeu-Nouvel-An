import { createHmac, timingSafeEqual } from "node:crypto";
import { BlobError, del, issueSignedToken, list, presignUrl, type IssuedSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import type { AlbumView, CarteAlbum } from "../types";
import { imageFile, isImageFile, isVideoFile, videoFile } from "./fichiers";
import { MAX_ANSWER, RoomError, tidy } from "./room";
import { getStore, redisSettings, type Fields } from "./store";

/**
 * L'album en ligne, côté serveur.
 * - Les fichiers sont dans Vercel Blob, en privé. Ils ne passent jamais par ce serveur : il signe des liens, et le navigateur envoie ou lit directement.
 * - La liste est dans la base Redis des parties : c:<id> = { name, at? }, o:<id> = sa place.
 * - Tout demande le mot de passe ALBUM_PASSWORD : les réponses sont dans l'album, et les invités connaissent l'adresse du site.
 */
/** À la place d'un code de partie : ceux-ci ont quatre consonnes, aucun ne peut tomber dessus */
const ALBUM = "ALBUM";
const FOLDER = "cest-qui/";
const HOUR = 60 * 60 * 1000;
const MO = 1024 * 1024;
/** L'offre gratuite s'arrête à 1 Go, et la dépasser bloque tout le stockage pendant 30 jours */
export const QUOTA = 900 * MO;
const MAX_IMAGE = 10 * MO;
/** Frein à qui essaierait des mots de passe au hasard, en ms */
const WRONG = process.env.NODE_ENV === "test" ? 0 : 1000;

/** Ce qui manque pour garder l'album en ligne ; s'il manque quelque chose, il reste dans le navigateur */
export function missingSettings(): string[] {
  const { ALBUM_PASSWORD, BLOB_STORE_ID, BLOB_READ_WRITE_TOKEN } = process.env;
  return [!redisSettings() && "la base Upstash for Redis", !(BLOB_STORE_ID || BLOB_READ_WRITE_TOKEN) && "le stockage Blob", !ALBUM_PASSWORD && "la variable ALBUM_PASSWORD"].filter((name) => name !== false);
}

/** Ce que le navigateur garde en cookie à la place du mot de passe */
const keyOf = (password: string) => createHmac("sha256", password).update("cestqui-album").digest("hex");

function isOpen(key: string | undefined): boolean {
  const expected = keyOf(process.env.ALBUM_PASSWORD ?? "");
  return key?.length === expected.length && timingSafeEqual(Buffer.from(key), Buffer.from(expected));
}

function requireOpen(key: string | undefined) {
  if (missingSettings().length > 0) throw new RoomError(409, "L'album en ligne n'est pas réglé sur ce site.");
  if (!isOpen(key)) throw new RoomError(401, "Ouvre d'abord l'album avec son mot de passe.");
}

/** Un refus de Vercel Blob garde son explication : seule la personne qui a le mot de passe la voit */
async function blob<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof BlobError) throw new RoomError(502, `Le stockage Vercel a refusé. ${error.message}`);
    throw error;
  }
}

function cardsOf(fields: Fields | null): CarteAlbum[] {
  return Object.entries(fields ?? {})
    .filter(([key]) => key.startsWith("c:"))
    .map(([key, value]) => ({ id: key.slice(2), ...(JSON.parse(value) as { name: string; at?: number }) }))
    .sort((a, b) => Number(fields![`o:${a.id}`]) - Number(fields![`o:${b.id}`]));
}

const readCards = async () => cardsOf(await getStore().read(ALBUM));

export async function getAlbum(key: string | undefined): Promise<AlbumView> {
  const missing = missingSettings();
  if (missing.length > 0) return { status: "local", missing: process.env.VERCEL ? missing : [] };
  if (!isOpen(key)) return { status: "locked" };
  return { status: "open", cards: await readCards() };
}

/** Le bon mot de passe donne la clé à garder en cookie */
export async function openAlbum(password: unknown): Promise<string> {
  if (missingSettings().length > 0) throw new RoomError(409, "L'album en ligne n'est pas réglé sur ce site.");
  const key = keyOf(typeof password === "string" ? password.trim() : "");
  if (isOpen(key)) return key;
  await new Promise((resolve) => setTimeout(resolve, WRONG));
  throw new RoomError(403, "Ce n'est pas le bon mot de passe.");
}

const readId = (id: unknown) => {
  if (typeof id !== "string" || !/^[a-z0-9]{1,20}$/.test(id)) throw new RoomError(400, "Cette photo n'existe pas.");
  return id;
};
const readName = (name: unknown) => tidy(name).slice(0, MAX_ANSWER);
const cardField = ({ name, at }: Omit<CarteAlbum, "id">) => JSON.stringify({ name, ...(at !== undefined && { at }) });

/** Ajoute une photo dont les fichiers viennent d'arriver, ou change l'image à deviner d'une vidéo */
export async function saveCard(key: string | undefined, rawId: unknown, { name, at }: Record<string, unknown>) {
  requireOpen(key);
  const id = readId(rawId);
  if (at !== undefined && !(typeof at === "number" && at >= 0 && at < 100_000)) throw new RoomError(400, "Cet instant n'existe pas dans la vidéo.");
  const card: CarteAlbum = { id, name: readName(name), at };
  const store = getStore();
  await store.claim(ALBUM, `o:${id}`, String(Date.now()));
  const before = (await readCards()).find((c) => c.id === id);
  await store.update(ALBUM, { [`c:${id}`]: cardField(card) });
  if (before && imageFile(before) !== imageFile(card)) await blob(() => del(FOLDER + imageFile(before)));
}

/** Seulement si la photo est encore là : un nom qui arrive en retard ne fait pas revenir une photo retirée */
export async function renameCard(key: string | undefined, rawId: unknown, name: unknown) {
  requireOpen(key);
  const id = readId(rawId);
  const card = (await readCards()).find((c) => c.id === id);
  if (card) await getStore().update(ALBUM, { [`c:${id}`]: cardField({ ...card, name: readName(name) }) });
}

export async function removeCard(key: string | undefined, rawId: unknown) {
  requireOpen(key);
  const id = readId(rawId);
  const card = (await readCards()).find((c) => c.id === id);
  if (!card) return;
  await getStore().update(ALBUM, {}, [`c:${id}`, `o:${id}`]);
  await blob(() => del([imageFile(card), ...(card.at === undefined ? [] : [videoFile(id)])].map((name) => FOLDER + name)));
}

export async function orderCards(key: string | undefined, ids: unknown) {
  requireOpen(key);
  const known = new Set((await readCards()).map((c) => c.id));
  const order = (Array.isArray(ids) ? ids : []).filter((id): id is string => known.has(id));
  if (order.length > 0) await getStore().update(ALBUM, Object.fromEntries(order.map((id, i) => [`o:${id}`, String(i)])));
}

async function storedFiles() {
  const files: { pathname: string; size: number }[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: FOLDER, cursor });
    files.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return files;
}

/** Vide l'album, y compris les fichiers d'un envoi interrompu, qui ne sont dans aucune liste */
export async function clearAlbum(key: string | undefined) {
  requireOpen(key);
  const fields = Object.keys((await getStore().read(ALBUM)) ?? {}).filter((field) => /^[co]:/.test(field));
  if (fields.length > 0) await getStore().update(ALBUM, {}, fields);
  await blob(async () => {
    const files = await storedFiles();
    if (files.length > 0) await del(files.map((file) => file.pathname));
  });
}

const spaceLeft = async () => QUOTA - (await storedFiles()).reduce((sum, file) => sum + file.size, 0);

/** Reste-t-il de la place pour une vidéo de cette taille ? */
export async function checkSpace(key: string | undefined, bytes: number) {
  requireOpen(key);
  const left = await blob(spaceLeft);
  if (!(bytes <= left)) throw new RoomError(413, `L'album en ligne est plein : il reste ${Math.max(0, Math.floor(left / MO))} Mo, cette vidéo en fait ${Math.ceil(bytes / MO)}.`);
}

/** Signe le lien avec lequel le navigateur envoie un fichier. Appelé par uploadPresigned, de @vercel/blob. */
export async function signUpload(key: string | undefined, body: unknown, request: Request) {
  requireOpen(key);
  return blob(() =>
    handleUploadPresigned({
      body: body as HandleUploadPresignedBody,
      request,
      // Exigée même sans onUploadCompleted, le seul à s'en servir
      webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY ?? "inutile",
      getSignedToken: async (pathname) => {
        const name = pathname.startsWith(FOLDER) ? pathname.slice(FOLDER.length) : "";
        const video = isVideoFile(name);
        if (!video && !isImageFile(name)) throw new RoomError(400, "Ce fichier n'a rien à faire dans l'album.");
        const limits = { maximumSizeInBytes: video ? Math.max(1, await spaceLeft()) : MAX_IMAGE, allowedContentTypes: [video ? "video/*" : "image/jpeg"] };
        // Un envoi en plusieurs morceaux sur une petite connexion peut durer
        const token = await issueSignedToken({ pathname, operations: ["put"], validUntil: Date.now() + 3 * HOUR, ...limits });
        return { token, urlOptions: { access: "private", addRandomSuffix: false, allowOverwrite: true, ...limits } };
      },
    }),
  );
}

/** Le droit de lire, demandé une fois par heure à Vercel ; chaque lien est ensuite signé ici */
let reading: IssuedSignedToken | undefined;

/** Un lien vers un fichier de l'album, valable une heure au plus */
export async function fileUrl(key: string | undefined, name: string): Promise<{ url: string }> {
  requireOpen(key);
  if (!isImageFile(name) && !isVideoFile(name)) throw new RoomError(404, "Ce fichier n'existe pas.");
  return blob(async () => {
    if (!reading || reading.validUntil < Date.now() + HOUR / 4) reading = await issueSignedToken({ operations: ["get"], validUntil: Date.now() + HOUR });
    const { presignedUrl } = await presignUrl(reading, { operation: "get", pathname: FOLDER + name, access: "private" });
    return { url: presignedUrl };
  });
}
