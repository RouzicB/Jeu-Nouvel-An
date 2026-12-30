"use client";

import { useMemo } from "react";
import type { CarteAlbum } from "../types";
import { read, store, useStored } from "./useStored";

/**
 * Ce que ce navigateur garde de l'album :
 * - deux listes, dans localStorage : les photos qui ne sont qu'ici, et la copie de la liste en ligne ;
 * - les fichiers, bien plus lourds, dans IndexedDB. Une vidéo y a deux entrées : elle-même, telle quelle, et son image à deviner.
 */
export const HERE = "cestqui-album";
export const ONLINE = "cestqui-album-en-ligne";
type List = typeof HERE | typeof ONLINE;

const BASE = "cestqui";
const FILES = "photos";

function parse(raw: string | null | undefined): CarteAlbum[] {
  try {
    return raw ? (JSON.parse(raw) as CarteAlbum[]) : [];
  } catch {
    return [];
  }
}

export const cardsIn = (list: List) => parse(read(list));
/** Relit la liste juste avant de l'écrire : plusieurs photos peuvent arriver en même temps */
export const editCards = (list: List, change: (cards: CarteAlbum[]) => CarteAlbum[]) => store(list, JSON.stringify(change(cardsIn(list))));

/** undefined tant que la page n'est pas prise en main par React */
export function useCards(list: List): CarteAlbum[] | undefined {
  const raw = useStored(list);
  return useMemo(() => (raw === undefined ? undefined : parse(raw)), [raw]);
}

let base: Promise<IDBDatabase> | undefined;
const open = () =>
  (base ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(BASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(FILES);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      base = undefined;
      reject(request.error);
    };
  }));

async function run<T>(mode: IDBTransactionMode, action: (files: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const transaction = (await open()).transaction(FILES, mode);
  const request = action(transaction.objectStore(FILES));
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

/** L'image d'une carte est rangée sous son identifiant, la vidéo sous celui-ci */
export const videoKey = (id: string) => `${id}-video`;

export const readCopy = (key: string) => run<Blob | undefined>("readonly", (files) => files.get(key) as IDBRequest<Blob | undefined>);
export const hasCopy = async (key: string) => (await run("readonly", (files) => files.count(key))) > 0;
/** Tout ou rien : une vidéo n'est jamais gardée sans son image */
export const saveCopies = (copies: [key: string, file: Blob][]) => run("readwrite", (files) => copies.map(([key, file]) => files.put(file, key)).at(-1)!);
export const dropCopies = (keys: string[]) => run("readwrite", (files) => keys.map((key) => files.delete(key)).at(-1)!);
