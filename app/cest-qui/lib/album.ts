"use client";

import { useMemo } from "react";
import type { CarteAlbum } from "../types";
import { toJpeg } from "./draw";
import { read, store, useStored } from "./useStored";
import { isVideo, keyFrame } from "./video";

/**
 * L'album : les photos et les vidéos à deviner. Elles restent dans le navigateur de l'ordinateur qui présente, rien n'est envoyé au serveur.
 * - la liste (identifiants et noms, dans l'ordre du jeu) dans localStorage ;
 * - les images, bien plus lourdes, dans IndexedDB. Une vidéo y a deux entrées : elle-même, telle quelle, et son image à deviner.
 */
const LIST = "cestqui-album";
const BASE = "cestqui";
const IMAGES = "photos";

function parse(raw: string | null | undefined): CarteAlbum[] {
  try {
    return raw ? (JSON.parse(raw) as CarteAlbum[]) : [];
  } catch {
    return [];
  }
}

/** Les photos de l'album ; undefined tant que la page n'est pas prise en main par React */
export function useAlbum(): CarteAlbum[] | undefined {
  const raw = useStored(LIST);
  return useMemo(() => (raw === undefined ? undefined : parse(raw)), [raw]);
}

/** Relit la liste juste avant de l'écrire : plusieurs photos peuvent arriver en même temps */
const edit = (change: (list: CarteAlbum[]) => CarteAlbum[]) => store(LIST, JSON.stringify(change(parse(read(LIST)))));

let base: Promise<IDBDatabase> | undefined;
const open = () =>
  (base ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(BASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(IMAGES);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      base = undefined;
      reject(request.error);
    };
  }));

async function run<T>(mode: IDBTransactionMode, action: (images: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const transaction = (await open()).transaction(IMAGES, mode);
  const request = action(transaction.objectStore(IMAGES));
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

const videoKey = (id: string) => `${id}-video`;

export const readImage = (id: string) => run<Blob | undefined>("readonly", (images) => images.get(id) as IDBRequest<Blob | undefined>);
export const readVideo = (id: string) => readImage(videoKey(id));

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
        await run("readwrite", (images) => {
          images.put(file, videoKey(id));
          return images.put(image, id);
        });
        edit((list) => [...list, { id, name, at }]);
      } else {
        const image = await shrink(file);
        await run("readwrite", (images) => images.put(image, id));
        edit((list) => [...list, { id, name }]);
      }
    } catch {
      refused.push(file);
    }
    onStep?.(i + 1);
  }
  return refused;
}

/** Change l'image à deviner d'une vidéo */
export async function setKeyImage(id: string, image: Blob, at: number) {
  await run("readwrite", (images) => images.put(image, id));
  edit((list) => list.map((c) => (c.id === id ? { ...c, at } : c)));
}

export const renamePhoto = (id: string, name: string) => edit((list) => list.map((c) => (c.id === id ? { ...c, name } : c)));

export async function removePhoto(id: string) {
  edit((list) => list.filter((c) => c.id !== id));
  await run("readwrite", (images) => {
    images.delete(videoKey(id));
    return images.delete(id);
  });
}

export async function emptyAlbum() {
  edit(() => []);
  await run("readwrite", (images) => images.clear());
}

/** Bat les photos comme un jeu de cartes */
export const shuffleAlbum = () =>
  edit((list) => {
    const deck = [...list];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  });
