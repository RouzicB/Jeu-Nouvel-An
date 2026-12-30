import { remarks } from "../data/remarks";
import type { Screen } from "../types";
import { fr } from "./typo";

/** Tirage stable : la même partie redonne la même blague si on revient sur la slide ou si on recharge la page */
export function pick(list: readonly string[], seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return list[hash % list.length];
}

/** La blague qui accompagne une réponse */
export function remarkOf({ winner, progress, misses, number }: Extract<Screen, { kind: "reveal" }>, code: string): string {
  const kind = winner ? (progress < 0.2 ? "flash" : progress >= 0.8 ? "late" : "found") : misses > 0 ? "missed" : "nobody";
  return fr(pick(remarks[kind], `${code}-${number}`));
}
