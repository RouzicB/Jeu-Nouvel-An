"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Clés gardées dans le navigateur, par soirée : un téléphone qui se rallume retrouve sa place */
export const hostStorage = (code: string) => `quiestle-regie-${code}`;
export const playerStorage = (code: string) => `quiestle-joueur-${code}`;

const CHANGE = "quiestle-storage";
/** Repli si le navigateur refuse localStorage (navigation privée) : la valeur tient jusqu'au rechargement */
const fallback = new Map<string, string>();

function read(key: string): string | null {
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
