/** Ce qu'un téléphone envoie à l'inscription : un émoji, ou une photo réduite, en JPEG (voir photo.ts) */
const JPEG = "data:image/jpeg;base64,";
/** Une photo de 320 px pèse 15 à 60 Ko ; en base64, un tiers de plus */
const MAX_PHOTO = 120_000;

/** Un seul signe à l'écran, même s'il compte plusieurs caractères (famille, couleur de peau…) */
const isEmoji = (text: string) =>
  text.length <= 40 && [...new Intl.Segmenter("fr", { granularity: "grapheme" }).segment(text)].length === 1 && /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}/u.test(text);

/** Émoji ou photo, prêt à être montré ou enregistré ; null si ce n'est ni l'un ni l'autre. `jpeg` : la photo seule, en base64. */
export function readAvatar(raw: string): { emoji: string } | { photo: string; jpeg: string } | null {
  if (raw.startsWith(JPEG)) {
    const jpeg = raw.slice(JPEG.length);
    // « /9j/ » : les premiers octets d'un vrai JPEG
    return raw.length <= MAX_PHOTO && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(jpeg) ? { photo: raw, jpeg } : null;
  }
  return isEmoji(raw) ? { emoji: raw } : null;
}
