"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Secondes entières qui restent avant `until` (heure du serveur), puis 0. `skew` : voir useRoom. */
export function useSecondsLeft(until: number, skew: number): number {
  const left = () => Math.max(0, Math.ceil((until + skew - Date.now()) / 1000));
  const subscribe = useCallback(
    (update: () => void) => {
      if (until + skew <= Date.now()) return () => {};
      const timer = setInterval(() => {
        update();
        if (until + skew <= Date.now()) clearInterval(timer);
      }, 100);
      return () => clearInterval(timer);
    },
    [until, skew],
  );
  return useSyncExternalStore(subscribe, left, () => 0);
}
