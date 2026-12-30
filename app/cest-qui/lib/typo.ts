export * from "../../lib/typo";

/**
 * Taille de police pour que `text` tienne dans `room`, sans dépasser `max` (en % d'écran 16/9).
 * `em` : largeur moyenne d'une lettre. Un texte `wrap` peut passer à la ligne entre deux mots.
 */
export function fitted(text: string, { room, max, em, wrap = false }: { room: number; max: number; em: number; wrap?: boolean }) {
  const longest = Math.max(1, ...(wrap ? text.split(/\s+/) : [text]).map((part) => part.length));
  return `calc(var(--u) * ${Math.min(max, room / (longest * em)).toFixed(2)})`;
}
