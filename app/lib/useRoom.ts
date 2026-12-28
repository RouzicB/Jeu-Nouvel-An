"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomView } from "../types";
import { ApiError, call } from "./client";

const EVERY = 2000;

/**
 * Suit la soirée : relit son état toutes les deux secondes (plus simple et plus solide qu'une connexion permanente
 * sur un Wi-Fi de fête, et compatible avec Vercel). En pause quand le téléphone est en veille.
 * `token` : undefined tant qu'on ne sait pas encore si cette personne a déjà rejoint.
 */
export function useRoom(code: string, token: string | null | undefined) {
  const [view, setView] = useState<RoomView | null>(null);
  const [problem, setProblem] = useState<"missing" | "offline" | null>(null);
  /** Augmente à chaque action : une lecture partie avant l'action est périmée, on l'ignore */
  const epoch = useRef(0);

  /** État renvoyé par une action (vote, changement de slide) : affiché tout de suite */
  const apply = useCallback((next: RoomView) => {
    epoch.current++;
    setView(next);
    setProblem(null);
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    let stopped = false;
    let timer = 0;
    const tick = async () => {
      window.clearTimeout(timer);
      const started = epoch.current;
      try {
        const next = await call<RoomView>(`/${code}`, { headers: token ? { "x-joueur": token } : {} });
        if (stopped) return;
        if (started === epoch.current) {
          setView(next);
          setProblem(null);
        }
      } catch (error) {
        if (stopped) return;
        if (error instanceof ApiError && error.status === 404) return setProblem("missing");
        setProblem("offline");
      }
      window.clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(tick, EVERY);
    };
    const onVisible = () => {
      if (!document.hidden) void tick();
    };
    void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [code, token]);

  return { view, problem, apply };
}
