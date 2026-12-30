"use client";

import { useEffect, useState } from "react";
import { prepare } from "./en-ligne";
import { deckStorage, useStored } from "./useStored";

/** Télécharge les photos de cette partie pendant que les gens s'inscrivent ; null quand tout est là. Seulement sur l'écran qui l'a lancée. */
export function usePrepare(code: string): { done: number; total: number } | null {
  const deck = useStored(deckStorage(code));
  const [step, setStep] = useState<{ done: number; total: number } | null>(null);
  useEffect(() => {
    if (!deck) return;
    const control = new AbortController();
    void prepare(JSON.parse(deck) as string[], setStep, control.signal).catch(() => setStep(null));
    return () => control.abort();
  }, [deck]);
  return step;
}
