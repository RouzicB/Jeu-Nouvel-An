"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DURATIONS } from "../data/site";
import type { Carte } from "../types";
import { call } from "./client";
import { deckStorage, durationStorage, hostStorage, store, useStored } from "./useStored";

/** Durée choisie sur la page des photos */
export function useDuration() {
  const stored = Number(useStored(durationStorage));
  return DURATIONS.find((d) => d === stored) ?? DURATIONS[1];
}

/** Crée la partie avec ces photos, puis ouvre l'écran de présentation */
export function useLaunch() {
  const router = useRouter();
  const duration = useDuration();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const launch = async (photos: Carte[]) => {
    setBusy(true);
    setError(null);
    try {
      const { code, hostKey } = await call<{ code: string; hostKey: string }>("", { method: "POST", body: { photos, duration } });
      store(hostStorage(code), hostKey);
      store(deckStorage(code), JSON.stringify(photos.map((photo) => photo.id)));
      router.push(`/cest-qui/presentation/${code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return { launch, busy, error };
}
