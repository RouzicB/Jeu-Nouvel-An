"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Clés gardées dans le navigateur, par partie : un téléphone qui se rallume retrouve sa place */
export const hostStorage = (code: string) => `cestqui-regie-${code}`;
export const playerStorage = (code: string) => `cestqui-joueur-${code}`;
/** Les photos d'une partie lancée d'ici, à télécharger d'avance si l'album est en ligne */
export const deckStorage = (code: string) => `cestqui-photos-${code}`;
/** Durée choisie pour les photos, commune à toutes les parties */
export const durationStorage = "cestqui-duree";

const CHANGE = "cestqui-storage";
/** Repli si le navigateur refuse localStorage (navigation privée) : la valeur tient jusqu'au rechargement */
const fallback = new Map<string, string>();

export function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? fallback.get(key) ?? null;
  } catch {
    return fallback.get(key) ?? null;
  }
}

export function store(key: string, value: string) {
  fallback.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}

const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGE, notify);
  return () => window.removeEventListener(CHANGE, notify);
};

/** Valeur gardée ; undefined tant que la page n'est pas prise en main par React, null si elle n'existe pas */
export const useStored = (key: string) =>
  useSyncExternalStore<string | null | undefined>(
    subscribe,
    useCallback(() => read(key), [key]),
    () => undefined,
  );
