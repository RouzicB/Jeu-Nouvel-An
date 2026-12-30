"use client";

import { useEffect, useState } from "react";
import { readVideo } from "./album";

/** L'adresse de la vidéo d'une carte ; undefined pendant le chargement, null si c'est une simple photo */
export function useVideo(id: string): string | null | undefined {
  const [state, setState] = useState<{ id: string; url: string | null }>();
  useEffect(() => {
    let url: string | null = null;
    let current = true;
    readVideo(id)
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
