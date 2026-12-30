/** @jest-environment node */
import { checkSpace, clearAlbum, fileUrl, getAlbum, openAlbum, orderCards, QUOTA, removeCard, renameCard, saveCard, signUpload } from "@/app/cest-qui/lib/album-serveur";
import type { AlbumView } from "@/app/cest-qui/types";

/** Les fichiers rangés chez Vercel : chemin → taille */
const mockFiles = new Map<string, number>();
jest.mock("@vercel/blob", () => ({
  BlobError: class BlobError extends Error {},
  del: jest.fn(async (paths: string | string[]) => [paths].flat().forEach((path) => mockFiles.delete(path))),
  list: jest.fn(async () => ({ blobs: [...mockFiles].map(([pathname, size]) => ({ pathname, size })), hasMore: false })),
  issueSignedToken: jest.fn(async (options: object) => ({ ...options, delegationToken: "d", clientSigningToken: "secret" })),
  presignUrl: jest.fn(async (_token: object, { pathname }: { pathname: string }) => ({ presignedUrl: `https://blob.test/${pathname}?signe` })),
}));
jest.mock("@vercel/blob/client", () => ({
  handleUploadPresigned: jest.fn(async ({ body, getSignedToken }) => getSignedToken(body.payload.pathname, null, false)),
}));
// La base : celle des tests est en mémoire, mais le site doit croire qu'elle est réglée
jest.mock("@/app/cest-qui/lib/store", () => {
  const store = jest.requireActual("@/app/cest-qui/lib/store");
  const memory = new store.MemoryStore();
  return { ...store, getStore: () => memory, redisSettings: () => ({ url: "https://redis.test", token: "jeton" }) };
});

const MO = 1024 * 1024;
let key: string;
const cards = async () => ((await getAlbum(key)) as Extract<AlbumView, { status: "open" }>).cards;
const upload = (pathname: string) => signUpload(key, { type: "blob.generate-presigned-url", payload: { pathname } }, new Request("https://site.test"));

beforeEach(async () => {
  process.env.ALBUM_PASSWORD = "champagne";
  process.env.BLOB_READ_WRITE_TOKEN = "jeton";
  delete process.env.VERCEL;
  key = await openAlbum("champagne");
  await clearAlbum(key);
});

test("sans réglage, l'album reste dans le navigateur ; en ligne, on dit ce qui manque", async () => {
  delete process.env.ALBUM_PASSWORD;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  expect(await getAlbum(undefined)).toEqual({ status: "local", missing: [] });
  process.env.VERCEL = "1";
  expect(await getAlbum(undefined)).toEqual({ status: "local", missing: ["le stockage Blob", "la variable ALBUM_PASSWORD"] });
  await expect(openAlbum("")).rejects.toMatchObject({ status: 409 });
});

test("sans le mot de passe, rien ne sort et rien n'entre", async () => {
  await saveCard(key, "abc", { name: "Emma" });
  await expect(openAlbum("mousseux")).rejects.toMatchObject({ status: 403 });
  await expect(openAlbum(undefined)).rejects.toMatchObject({ status: 403 });
  for (const wrong of [undefined, "", "0".repeat(64), `${key}0`]) {
    expect(await getAlbum(wrong)).toEqual({ status: "locked" });
    await expect(fileUrl(wrong, "abc.jpg")).rejects.toMatchObject({ status: 401 });
    await expect(signUpload(wrong, {}, new Request("https://site.test"))).rejects.toMatchObject({ status: 401 });
    await expect(saveCard(wrong, "x", { name: "x" })).rejects.toMatchObject({ status: 401 });
    await expect(renameCard(wrong, "abc", "x")).rejects.toMatchObject({ status: 401 });
    await expect(removeCard(wrong, "abc")).rejects.toMatchObject({ status: 401 });
    await expect(orderCards(wrong, ["abc"])).rejects.toMatchObject({ status: 401 });
    await expect(clearAlbum(wrong)).rejects.toMatchObject({ status: 401 });
    await expect(checkSpace(wrong, 1)).rejects.toMatchObject({ status: 401 });
  }
  expect(await cards()).toEqual([{ id: "abc", name: "Emma" }]);
});

test("ajouter, renommer, changer l'ordre", async () => {
  await saveCard(key, "a", { name: "  Emma  " });
  await saveCard(key, "b", { name: "Omar", at: 2.5 });
  await renameCard(key, "a", "Emma Watson");
  await orderCards(key, ["b", "inconnu", "a"]);
  expect(await cards()).toEqual([{ id: "b", name: "Omar", at: 2.5 }, { id: "a", name: "Emma Watson" }]);
  // Une nouvelle photo se met à la fin, même après un mélange
  await saveCard(key, "c", { name: "Zoé" });
  expect((await cards()).map((c) => c.id)).toEqual(["b", "a", "c"]);
});

test("un nom qui arrive après coup ne fait pas revenir une photo retirée", async () => {
  await saveCard(key, "a", { name: "Emma" });
  await removeCard(key, "a");
  await renameCard(key, "a", "Emma Watson");
  expect(await cards()).toEqual([]);
});

test("les fichiers suivent : nouvelle image, photo retirée, album vidé", async () => {
  for (const name of ["v-2500.jpg", "v-video", "p.jpg", "perdu-video"]) mockFiles.set(`cest-qui/${name}`, 1);
  await saveCard(key, "v", { name: "Omar", at: 2.5 });
  await saveCard(key, "p", { name: "Emma" });
  mockFiles.set("cest-qui/v-4000.jpg", 1);
  await saveCard(key, "v", { name: "Omar", at: 4 });
  expect([...mockFiles.keys()].sort()).toEqual(["cest-qui/p.jpg", "cest-qui/perdu-video", "cest-qui/v-4000.jpg", "cest-qui/v-video"]);
  await removeCard(key, "v");
  expect([...mockFiles.keys()].sort()).toEqual(["cest-qui/p.jpg", "cest-qui/perdu-video"]);
  // « perdu » : une vidéo dont l'envoi s'est arrêté avant la fin
  await clearAlbum(key);
  expect(mockFiles.size).toBe(0);
  expect(await cards()).toEqual([]);
});

test("on n'envoie que des images et des vidéos de l'album, dans la place qui reste", async () => {
  mockFiles.set("cest-qui/gros-video", QUOTA - 100 * MO);
  expect(await upload("cest-qui/abc-video")).toMatchObject({ token: { pathname: "cest-qui/abc-video", operations: ["put"], maximumSizeInBytes: 100 * MO, allowedContentTypes: ["video/*"] }, urlOptions: { access: "private" } });
  expect(await upload("cest-qui/abc-2500.jpg")).toMatchObject({ token: { allowedContentTypes: ["image/jpeg"] } });
  for (const path of ["abc.jpg", "cest-qui/../abc.jpg", "cest-qui/page.html", "autre/abc.jpg", "cest-qui/"]) await expect(upload(path)).rejects.toMatchObject({ status: 400 });
  await expect(checkSpace(key, 100 * MO)).resolves.toBeUndefined();
  await expect(checkSpace(key, 101 * MO)).rejects.toMatchObject({ status: 413 });
  await expect(checkSpace(key, NaN)).rejects.toMatchObject({ status: 413 });
});

test("un lien pour lire, et seulement un fichier de l'album", async () => {
  expect(await fileUrl(key, "abc-video")).toEqual({ url: "https://blob.test/cest-qui/abc-video?signe" });
  await expect(fileUrl(key, "../secret")).rejects.toMatchObject({ status: 404 });
});

test("identifiant ou instant farfelu : refusé", async () => {
  await expect(saveCard(key, "../x", { name: "x" })).rejects.toMatchObject({ status: 400 });
  await expect(saveCard(key, "x", { name: "x", at: -1 })).rejects.toMatchObject({ status: 400 });
  await expect(saveCard(key, "x", { name: "x", at: "2" })).rejects.toMatchObject({ status: 400 });
});
