import { uploadPresigned } from "@vercel/blob/client";
import { removePhoto, renamePhoto } from "@/app/cest-qui/lib/album";
import { cardsIn, editCards, HERE, ONLINE } from "@/app/cest-qui/lib/copies";
import { prepare, readImage, readVideo, sendAll, sync } from "@/app/cest-qui/lib/en-ligne";
import type { CarteAlbum } from "@/app/cest-qui/types";

/** jsdom n'a pas d'IndexedDB */
const mockCopies = new Map<string, Blob>();
jest.mock("@/app/cest-qui/lib/copies", () => ({
  ...jest.requireActual("@/app/cest-qui/lib/copies"),
  readCopy: async (key: string) => mockCopies.get(key),
  hasCopy: async (key: string) => mockCopies.has(key),
  saveCopies: async (copies: [string, Blob][]) => copies.forEach(([key, file]) => mockCopies.set(key, file)),
  dropCopies: async (keys: string[]) => keys.forEach((key) => mockCopies.delete(key)),
}));
jest.mock("@vercel/blob/client", () => ({ uploadPresigned: jest.fn(async () => ({})) }));

const uploads = uploadPresigned as jest.Mock;
const sent = () => uploads.mock.calls.map(([path]) => path);
const photo = (name: string) => new Blob([name], { type: "image/jpeg" });

let online: CarteAlbum[];
let refuse: (url: string, method: string) => number | undefined;
let requests: string[];

beforeEach(async () => {
  mockCopies.clear();
  localStorage.clear();
  editCards(HERE, () => []);
  editCards(ONLINE, () => []);
  uploads.mockReset().mockResolvedValue({});
  online = [];
  refuse = () => undefined;
  requests = [];
  global.fetch = jest.fn(async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    requests.push(`${method} ${url}`);
    const status = refuse(url, method);
    if (status) return { ok: false, status, json: async () => ({ error: `refus ${status}` }) };
    if (url.startsWith("https://blob.test")) return { ok: true, status: 200, blob: async () => photo(url) };
    if (url.includes("/fichiers/")) return { ok: true, status: 200, json: async () => ({ url: `https://blob.test/${url.split("/").at(-1)}` }) };
    return { ok: true, status: 200, json: async () => (url === "/cest-qui/api/album" && method === "GET" ? { status: "open", cards: online } : {}) };
  }) as unknown as typeof fetch;
  await sync();
  requests = [];
});

const here = (...cards: CarteAlbum[]) => {
  editCards(HERE, () => cards);
  for (const { id, at } of cards) {
    mockCopies.set(id, photo(id));
    if (at !== undefined) mockCopies.set(`${id}-video`, new Blob(["film"], { type: "video/mp4" }));
  }
};

test("mettre en ligne : les fichiers d'abord, puis la place dans la liste", async () => {
  here({ id: "p", name: "Emma" }, { id: "v", name: "Omar", at: 2.5 });
  expect(await sendAll(() => {})).toBeNull();
  expect(sent()).toEqual(["cest-qui/p.jpg", "cest-qui/v-video", "cest-qui/v-2500.jpg"]);
  expect(requests.filter((r) => r.startsWith("PUT"))).toEqual(["PUT /cest-qui/api/album/cartes/p", "PUT /cest-qui/api/album/cartes/v"]);
  expect(cardsIn(HERE)).toEqual([]);
  expect(cardsIn(ONLINE)).toEqual([{ id: "p", name: "Emma" }, { id: "v", name: "Omar", at: 2.5 }]);
});

test("le réseau lâche : les photos restent ici, et repartent au deuxième essai", async () => {
  here({ id: "a", name: "A" }, { id: "b", name: "B" });
  uploads.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("coupure"));
  expect(await sendAll(() => {})).toMatch(/L'envoi s'est arrêté/);
  expect(cardsIn(ONLINE).map((c) => c.id)).toEqual(["a"]);
  expect(cardsIn(HERE).map((c) => c.id)).toEqual(["b"]);
  expect(await sendAll(() => {})).toBeNull();
  expect(cardsIn(HERE)).toEqual([]);
});

test("plus de place pour une vidéo : les photos suivantes passent quand même", async () => {
  here({ id: "v", name: "V", at: 1 }, { id: "p", name: "P" });
  refuse = (url) => (url.includes("octets") ? 413 : undefined);
  expect(await sendAll(() => {})).toBe("refus 413");
  expect(cardsIn(HERE).map((c) => c.id)).toEqual(["v"]);
  expect(cardsIn(ONLINE).map((c) => c.id)).toEqual(["p"]);
});

test("nom écrit, ou photo retirée, pendant l'envoi", async () => {
  here({ id: "a", name: "" }, { id: "b", name: "B" });
  uploads.mockImplementation(async (path: string) => {
    if (path.includes("/a")) renamePhoto("a", "Alice");
    if (path.includes("/b")) await removePhoto("b");
  });
  expect(await sendAll(() => {})).toBeNull();
  expect(cardsIn(ONLINE)).toEqual([{ id: "a", name: "Alice" }]);
  // Ses fichiers venaient d'arriver : ils ne doivent pas traîner
  expect(requests).toContain("DELETE /cest-qui/api/album/cartes/b");
});

test("une avancée annoncée après la fin ne rouvre pas l'envoi", async () => {
  here({ id: "v", name: "V", at: 1 });
  let late = () => {};
  uploads.mockImplementation(async (path: string, _file: Blob, { onUploadProgress }) => {
    if (path.endsWith("-video")) late = () => onUploadProgress({ percentage: 100 });
  });
  const steps = jest.fn();
  await sendAll(steps);
  steps.mockClear();
  late();
  expect(steps).not.toHaveBeenCalled();
});

test("une photo préparée sur un autre ordinateur est téléchargée une seule fois", async () => {
  online = [{ id: "v", name: "Omar", at: 2.5 }];
  await sync();
  requests = [];
  await Promise.all([readImage("v"), readImage("v"), readVideo("v")]);
  await readImage("v");
  expect(requests.filter((r) => r.includes("blob.test")).sort()).toEqual(["GET https://blob.test/v-2500.jpg", "GET https://blob.test/v-video"]);
});

test("une simple photo n'a pas de vidéo, et une photo inconnue n'est pas dans l'album", async () => {
  online = [{ id: "p", name: "Emma" }];
  await sync();
  requests = [];
  expect(await readVideo("p")).toBeUndefined();
  expect(requests).toEqual([]);
  expect(await readImage("inconnue")).toBeUndefined();
});

test("la liste en ligne fait foi : les copies périmées partent", async () => {
  online = [{ id: "v", name: "Omar", at: 2 }, { id: "p", name: "Emma" }];
  await sync();
  for (const key of ["v", "v-video", "p"]) mockCopies.set(key, photo(key));
  online = [{ id: "v", name: "Omar", at: 5 }];
  await sync();
  expect([...mockCopies.keys()]).toEqual(["v-video"]);
});

test("avant la partie : seulement ses photos, seulement ce qui manque, les images d'abord", async () => {
  online = [{ id: "a", name: "A", at: 1 }, { id: "b", name: "B" }, { id: "c", name: "C" }];
  await sync();
  mockCopies.set("b", photo("b"));
  requests = [];
  const steps: unknown[] = [];
  await prepare(["c", "b", "a"], (step) => steps.push(step), new AbortController().signal);
  expect(requests.filter((r) => r.includes("blob.test")).map((r) => r.split("/").at(-1))).toEqual(["c.jpg", "a-1000.jpg", "a-video"]);
  expect(steps).toEqual([{ done: 0, total: 3 }, { done: 1, total: 3 }, { done: 2, total: 3 }, null]);
});
