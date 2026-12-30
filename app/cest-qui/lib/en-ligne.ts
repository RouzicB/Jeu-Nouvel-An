"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { AlbumView, CarteAlbum } from "../types";
import { ApiError, callAlbum } from "./client";
import { cardsIn, dropCopies, editCards, hasCopy, HERE, ONLINE, readCopy, saveCopies, videoKey } from "./copies";
import { imageFile, videoFile } from "./fichiers";

/**
 * L'album en ligne, côté navigateur (côté serveur : album-serveur.ts). La liste en ligne fait foi ; ce navigateur en garde une copie,
 * fichiers compris : pendant la partie, rien n'attend le réseau.
 */
export type Session = { status: "local" | "locked" | "open"; missing: string[]; problem: string | null } | { status: "lost"; missing: string[]; problem: string };

let session: Session | undefined;
const listeners = new Set<() => void>();
function setSession(next: Session) {
  session = next;
  for (const notify of listeners) notify();
}
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

export const isOnline = () => session?.status === "open";

/** Recopie la liste en ligne, et jette les fichiers qui ne vont plus avec */
async function adopt(cards: CarteAlbum[]) {
  const stale = cardsIn(ONLINE).flatMap((old) => {
    const now = cards.find((c) => c.id === old.id);
    return !now ? [old.id, videoKey(old.id)] : now.at !== old.at ? [old.id] : [];
  });
  if (stale.length > 0) await dropCopies(stale).catch(() => {});
  editCards(ONLINE, () => cards);
}

let syncing: Promise<void> | undefined;
/** Demande au serveur où en est l'album */
export const sync = () => (syncing ??= refresh().finally(() => (syncing = undefined)));

async function refresh() {
  try {
    const view = await callAlbum<AlbumView>("", { tries: 3 });
    if (view.status === "open") await adopt(view.cards);
    setSession({ status: view.status, missing: view.status === "local" ? view.missing : [], problem: null });
  } catch (error) {
    setSession({ status: "lost", missing: [], problem: (error as Error).message });
  }
}

/** undefined tant que le serveur n'a pas répondu */
export function useSession(): Session | undefined {
  useEffect(() => void sync(), []);
  return useSyncExternalStore(subscribe, () => session, () => undefined);
}

export async function unlock(password: string) {
  await callAlbum("/cle", { method: "POST", body: { password } });
  await sync();
}

/** Enregistre un changement en ligne ; il est déjà à l'écran, donc un raté doit se voir */
export async function save(path: string, method: string, body?: unknown, keepalive = false) {
  try {
    await callAlbum(path, { method, body, tries: 3, timeout: 15_000, keepalive });
    if (session?.status === "open" && session.problem) setSession({ ...session, problem: null });
  } catch (error) {
    if (session?.status === "open") setSession({ ...session, problem: `Le dernier changement n'est pas enregistré en ligne. ${(error as Error).message}` });
  }
}

/** Au-delà, un fichier part en plusieurs morceaux : une coupure n'en refait qu'un */
const BIG = 20 * 1024 * 1024;

export async function upload(name: string, file: Blob, type: string, onProgress?: (percentage: number) => void) {
  const { uploadPresigned } = await import("@vercel/blob/client");
  try {
    await uploadPresigned(`cest-qui/${name}`, file, {
      access: "private",
      handleUploadUrl: "/cest-qui/api/album/envoi",
      contentType: type,
      multipart: file.size > BIG,
      onUploadProgress: ({ percentage }) => onProgress?.(percentage),
    });
  } catch (error) {
    throw new Error(`L'envoi s'est arrêté : vérifie la connexion, puis réessaie. (${(error as Error).message})`);
  }
}

/** Met en ligne une photo qui n'était qu'ici : ses fichiers d'abord, puis sa place dans la liste */
async function send({ id, at }: CarteAlbum, onProgress: (percentage: number) => void): Promise<void> {
  const here = () => cardsIn(HERE).find((c) => c.id === id);
  const image = await readCopy(id);
  if (!image) throw new Error("Une photo a disparu de ce navigateur : retire-la et remets-la.");
  if (at !== undefined) {
    const video = await readCopy(videoKey(id));
    if (!video) throw new Error("Une vidéo a disparu de ce navigateur : retire-la et remets-la.");
    await callAlbum(`/envoi?octets=${video.size}`, { tries: 3 });
    await upload(videoFile(id), video, video.type || "video/mp4", onProgress);
  }
  await upload(imageFile({ id, at }), image, "image/jpeg");
  // Pendant l'envoi, elle a pu changer de nom ou d'image, ou être retirée
  let card = here();
  if (card && card.at !== at) return send(card, onProgress);
  const name = card?.name ?? "";
  await callAlbum(`/cartes/${id}`, { method: "PUT", body: { name, at }, tries: 3 });
  card = here();
  if (!card) return save(`/cartes/${id}`, "DELETE");
  const sent = card;
  editCards(ONLINE, (cards) => [...cards.filter((c) => c.id !== id), sent]);
  editCards(HERE, (cards) => cards.filter((c) => c.id !== id));
  if (sent.name !== name) await save(`/cartes/${id}`, "PATCH", { name: sent.name });
}

export interface Sending {
  done: number;
  total: number;
  /** Avancée du fichier en cours, de 0 à 100 */
  percentage: number;
}

let sending: Promise<string | null> | undefined;
/** Met en ligne toutes les photos qui ne sont qu'ici ; rend ce qui a coincé. Celles qui n'ont pas pu partir restent ici, prêtes à repartir. */
export const sendAll = (onStep: (step: Sending) => void) => (sending ??= sendEach(onStep).finally(() => (sending = undefined)));

async function sendEach(onStep: (step: Sending) => void): Promise<string | null> {
  const tried = new Set<string>();
  let problem: string | null = null;
  for (;;) {
    // Relue à chaque tour : d'autres photos ont pu être ajoutées entre-temps
    const card = cardsIn(HERE).find((c) => !tried.has(c.id));
    if (!card) return problem;
    const done = tried.size;
    const total = done + cardsIn(HERE).filter((c) => !tried.has(c.id)).length;
    onStep({ done, total, percentage: 0 });
    tried.add(card.id);
    let over = false;
    try {
      // La librairie donne sa dernière avancée un peu après la fin : l'écran croirait que l'envoi continue
      await send(card, (percentage) => over || onStep({ done, total, percentage: Math.round(percentage) }));
    } catch (error) {
      problem = (error as Error).message;
      // Plus de place pour celle-ci : les suivantes sont peut-être plus légères. Sinon, inutile d'insister.
      if (!(error instanceof ApiError && error.status === 413)) return problem;
    } finally {
      over = true;
    }
  }
}

const fetching = new Map<string, Promise<Blob | undefined>>();

/** Télécharge un fichier de l'album et en garde une copie ; demandé deux fois en même temps, il n'est téléchargé qu'une */
function download(key: string, name: string): Promise<Blob | undefined> {
  let request = fetching.get(key);
  if (!request) {
    request = (async () => {
      const { url } = await callAlbum<{ url: string }>(`/fichiers/${name}`, { tries: 3 });
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`Fichier introuvable (${answer.status})`);
      const file = await answer.blob();
      await saveCopies([[key, file]]).catch(() => {});
      return file;
    })().finally(() => fetching.delete(key));
    fetching.set(key, request);
  }
  return request;
}

async function onlineCard(id: string): Promise<CarteAlbum | undefined> {
  if (cardsIn(HERE).some((c) => c.id === id)) return undefined;
  const find = () => cardsIn(ONLINE).find((c) => c.id === id);
  const known = find();
  if (known) return known;
  // Cet écran n'a peut-être jamais ouvert l'album
  await sync();
  return find();
}

/** L'image d'une carte ; undefined si ce navigateur n'a pas accès à l'album */
export async function readImage(id: string): Promise<Blob | undefined> {
  const copy = await readCopy(id).catch(() => undefined);
  if (copy) return copy;
  const card = await onlineCard(id);
  return card && download(id, imageFile(card));
}

/** La vidéo d'une carte ; undefined si c'est une simple photo */
export async function readVideo(id: string): Promise<Blob | undefined> {
  const copy = await readCopy(videoKey(id)).catch(() => undefined);
  if (copy) return copy;
  const card = await onlineCard(id);
  return card?.at === undefined ? undefined : download(videoKey(id), videoFile(id));
}

/** Télécharge d'avance ce qui manque pour jouer avec ces photos : les images d'abord, puis les vidéos. */
export async function prepare(ids: string[], onStep: (step: { done: number; total: number } | null) => void, signal: AbortSignal) {
  const cards = cardsIn(ONLINE).filter((c) => ids.includes(c.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const wanted = [...cards.map((c) => ({ key: c.id, get: () => readImage(c.id) })), ...cards.filter((c) => c.at !== undefined).map((c) => ({ key: videoKey(c.id), get: () => readVideo(c.id) }))];
  const missing = [];
  for (const file of wanted) if (!(await hasCopy(file.key).catch(() => true))) missing.push(file);
  for (const [done, file] of missing.entries()) {
    if (signal.aborted) return;
    onStep({ done, total: missing.length });
    // Un raté sera redemandé quand la photo s'affichera
    await file.get().catch(() => undefined);
  }
  if (!signal.aborted) onStep(null);
}
