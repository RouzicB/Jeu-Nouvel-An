"use client";

import { useEffect, useState } from "react";
import sizes from "../../data/scrap-sizes.json";
import { scrapUrl } from "../components/scrap/Scrap";
import { essaiSrc } from "../data/essai";
import { readImage } from "./album";

const loaded = new Map<string, HTMLImageElement>();

async function load(id: string): Promise<HTMLImageElement | null> {
  const known = loaded.get(id);
  if (known) return known;
  const essai = essaiSrc(id);
  const blob = essai ? null : await readImage(id);
  if (!essai && !blob) return null;
  const image = new Image();
  // D'un GIF, la version fixe : il n'y a rien à deviner dans une image qui bouge
  image.src = essai ? scrapUrl(essai, Boolean(sizes[essai][2])) : URL.createObjectURL(blob!);
  await image.decode();
  loaded.set(id, image);
  return image;
}

/** À appeler quand l'image d'une carte vient de changer */
export const forgetPhoto = (id: string) => loaded.delete(id);

/**
 * L'image d'une carte ; undefined pendant le chargement, null si elle n'est pas sur cet ordinateur.
 * `version` : relit l'image quand elle change (l'instant choisi dans une vidéo).
 */
export function usePhoto(id: string, version?: number): HTMLImageElement | null | undefined {
  const [state, setState] = useState<{ id: string; image: HTMLImageElement | null }>();
  useEffect(() => {
    let current = true;
    load(id)
      .catch(() => null)
      .then((image) => {
        if (current) setState({ id, image });
      });
    return () => {
      current = false;
    };
  }, [id, version]);
  return state?.id === id ? state.image : undefined;
}
