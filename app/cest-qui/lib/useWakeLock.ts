"use client";

import { useEffect } from "react";

/** Garde l'écran allumé : un téléphone en veille ne buzze pas. Les navigateurs ne le permettent que sur un site en https. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const ask = async () => {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock?.request("screen");
        if (gone) void lock?.release();
      } catch {
        // Batterie faible ou refus : tant pis
      }
    };
    void ask();
    // Le verrou saute dès qu'on quitte la page des yeux
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release().catch(() => {});
    };
  }, []);
}
