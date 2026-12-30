"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RoomView } from "../types";
import { ApiError, call, pause } from "./client";

/** Le serveur garde la requête 8 s au plus : sans réponse à 12 s, le Wi-Fi l'a perdue */
const PATIENCE = 12_000;
/** Écart minimal entre deux requêtes, pour regrouper une rafale de modifications */
const GAP = 100;

/**
 * Suit la partie en direct : une requête reste ouverte, le serveur y répond dès que quelque chose change, et on redemande la suite.
 * Aussi rapide qu'une connexion permanente, mais plus solide sur un Wi-Fi de fête : une requête perdue est simplement refaite.
 * En pause quand le téléphone est en veille.
 *
 * `token` : undefined tant qu'on ne sait pas encore si cette personne a déjà rejoint.
 * `initial` : l'état arrivé avec la page, vu par quelqu'un qui n'a pas rejoint.
 * `skew` : avance de la montre de cet appareil sur celle du serveur, en ms.
 */
export function useRoom(code: string, token: string | null | undefined, initial: RoomView | null = null) {
  const [latest, setLatest] = useState<{ view: RoomView; skew: number } | null>(null);
  const [problem, setProblem] = useState<"missing" | "offline" | null>(null);
  /** La modification affichée */
  const rev = useRef<number | undefined>(undefined);
  const start = initial?.rev;

  /** Affiche un état, sauf s'il est plus vieux que celui à l'écran : les réponses peuvent se croiser */
  const apply = useCallback((next: RoomView) => {
    setProblem(null);
    if (rev.current !== undefined && next.rev < rev.current) return;
    rev.current = next.rev;
    setLatest({ view: next, skew: Date.now() - next.now });
  }, []);

  useEffect(() => {
    if (token === undefined) return;
    // Avec un jeton, l'état arrivé avec la page ne suffit pas : la première réponse doit venir tout de suite
    rev.current = token === null ? start : undefined;
    let request = new AbortController();

    const follow = async () => {
      request.abort();
      request = new AbortController();
      const { signal } = request;
      let failures = 0;
      while (!signal.aborted && !document.hidden) {
        const since = rev.current;
        const started = Date.now();
        try {
          const next = await call<RoomView>(`/${code}${since === undefined ? "" : `?depuis=${since}`}`, {
            headers: token ? { "x-joueur": token } : {},
            timeout: PATIENCE,
            signal,
          });
          if (signal.aborted) return;
          failures = 0;
          if (next.rev === rev.current) setProblem(null);
          else apply(next);
          await pause(GAP - (Date.now() - started));
        } catch (error) {
          if (signal.aborted) return;
          if (error instanceof ApiError && error.status === 404) return setProblem("missing");
          // Un raté isolé passe inaperçu
          if (++failures > 1) setProblem("offline");
          await pause(Math.min(failures * 500, 2000));
        }
      }
    };
    const resume = () => {
      if (!document.hidden) void follow();
    };
    void follow();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      request.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [code, token, start, apply]);

  return { view: latest?.view ?? (token === null ? initial : null), skew: latest?.skew ?? 0, problem, apply };
}
