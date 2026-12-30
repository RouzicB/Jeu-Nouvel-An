"use client";

import type { CarteAlbum } from "../types";
import { cardsIn, dropCopies, editCards, HERE, ONLINE, saveCopies, useCards, videoKey } from "./copies";
import { toJpeg } from "./draw";
import { isOnline, save, upload, useSession, type Session } from "./en-ligne";
import { imageFile } from "./fichiers";
import { isVideo, keyFrame } from "./video";

/**
 * L'album : les photos et les vidéos à deviner. Il est en ligne si le site est réglé pour (en-ligne.ts), sinon dans ce navigateur (copies.ts).
 * Dans les deux cas, une photo ajoutée est d'abord gardée ici ; en ligne, sendAll l'envoie ensuite.
 */
export interface Album {
  session: Session;
  /** Toutes les photos, dans l'ordre du jeu */
  cards: CarteAlbum[];
  /** Parmi elles, combien attendent encore d'être mises en ligne */
  waiting: number;
}

/** undefined tant qu'on ne sait pas où est l'album */
export function useAlbum(): Album | undefined {
  const session = useSession();
  const here = useCards(HERE);
  const online = useCards(ONLINE);
  if (!session || !here || !online) return undefined;
  if (session.status === "local") return { session, cards: here, waiting: 0 };
  if (session.status === "open") return { session, cards: [...online, ...here], waiting: here.length };
  return { session, cards: [], waiting: 0 };
}

const inHere = (id: string) => cardsIn(HERE).some((c) => c.id === id);

/** « Emma Watson.jpg » donne le nom ; « IMG_2041.jpg » ou « capture d'écran (3).png » n'apprennent rien */
export function guessName(fileName: string): string {
  const name = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s*\(\d+\)$/, "").replace(/\s+/g, " ").trim();
  const useless = /\d{3,}|^(img|image|images|dsc|pxl|photo|capture|screenshot|whatsapp|unnamed|sans titre|t[ée]l[ée]chargement|download)\b/i.test(name);
  return useless || name.length > 60 ? "" : name;
}

async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await toJpeg(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Ajoute des photos et des vidéos à la suite ; rend les fichiers qui n'ont pas pu être lus. `onStep` : combien sont passés. */
export async function addPhotos(files: File[], onStep?: (done: number) => void): Promise<File[]> {
  // Demande au navigateur de ne pas faire le ménage dans cet album
  void navigator.storage?.persist?.().catch(() => {});
  const refused: File[] = [];
  for (const [i, file] of files.entries()) {
    try {
      const id = Math.random().toString(36).slice(2, 12);
      const name = guessName(file.name);
      if (isVideo(file)) {
        const { image, at } = await keyFrame(file);
        await saveCopies([[videoKey(id), file], [id, image]]);
        editCards(HERE, (cards) => [...cards, { id, name, at }]);
      } else {
        await saveCopies([[id, await shrink(file)]]);
        editCards(HERE, (cards) => [...cards, { id, name }]);
      }
    } catch {
      refused.push(file);
    }
    onStep?.(i + 1);
  }
  return refused;
}

const change = (id: string, changes: Partial<CarteAlbum>) => editCards(inHere(id) ? HERE : ONLINE, (cards) => cards.map((c) => (c.id === id ? { ...c, ...changes } : c)));

/** Change l'image à deviner d'une vidéo */
export async function setKeyImage(id: string, image: Blob, at: number) {
  if (!inHere(id)) await upload(imageFile({ id, at }), image, "image/jpeg");
  await saveCopies([[id, image]]);
  change(id, { at });
  if (!inHere(id)) await save(`/cartes/${id}`, "PUT", { name: cardsIn(ONLINE).find((c) => c.id === id)?.name, at });
}

/** Les noms partent en ligne quand on arrête d'écrire, pas à chaque lettre */
const TYPING = 500;
const typing = new Map<string, ReturnType<typeof setTimeout>>();

function sendName(id: string, leaving = false) {
  clearTimeout(typing.get(id));
  if (!typing.delete(id)) return;
  const card = cardsIn(ONLINE).find((c) => c.id === id);
  if (card) void save(`/cartes/${id}`, "PATCH", { name: card.name }, leaving);
}

// Page fermée en pleine frappe : le nom part quand même
if (typeof window !== "undefined") window.addEventListener("pagehide", () => [...typing.keys()].forEach((id) => sendName(id, true)));

export function renamePhoto(id: string, name: string) {
  change(id, { name });
  if (inHere(id)) return;
  clearTimeout(typing.get(id));
  typing.set(id, setTimeout(() => sendName(id), TYPING));
}

export async function removePhoto(id: string) {
  const local = inHere(id);
  clearTimeout(typing.get(id));
  typing.delete(id);
  editCards(local ? HERE : ONLINE, (cards) => cards.filter((c) => c.id !== id));
  await dropCopies([id, videoKey(id)]);
  if (!local) await save(`/cartes/${id}`, "DELETE");
}

export async function emptyAlbum() {
  const online = isOnline();
  const ids = [...cardsIn(HERE), ...(online ? cardsIn(ONLINE) : [])].map((c) => c.id);
  editCards(HERE, () => []);
  if (online) editCards(ONLINE, () => []);
  if (ids.length > 0) await dropCopies(ids.flatMap((id) => [id, videoKey(id)]));
  if (online) await save("", "DELETE");
}

/** Bat les photos comme un jeu de cartes */
function shuffled(cards: CarteAlbum[]) {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export async function shuffleAlbum() {
  editCards(HERE, shuffled);
  if (!isOnline()) return;
  editCards(ONLINE, shuffled);
  await save("", "PATCH", { order: cardsIn(ONLINE).map((c) => c.id) });
}
