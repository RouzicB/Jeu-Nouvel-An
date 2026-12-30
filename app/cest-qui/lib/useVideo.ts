"use client";

import { useEffect, useState } from "react";
import { essaiSrc } from "../data/essai";
import { readVideo } from "./en-ligne";

/** L'adresse de la vidéo d'une carte ; undefined pendant le chargement, null si c'est une simple photo */
export function useVideo(id: string): string | null | undefined {
  const [state, setState] = useState<{ id: string; url: string | null }>();
  useEffect(() => {
    let url: string | null = null;
    let current = true;
    (essaiSrc(id) ? Promise.resolve(undefined) : readVideo(id))
      .catch(() => undefined)
      .then((video) => {
        if (!current) return;
        url = video ? URL.createObjectURL(video) : null;
        setState({ id, url });
      });
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return state?.id === id ? state.url : undefined;
}
