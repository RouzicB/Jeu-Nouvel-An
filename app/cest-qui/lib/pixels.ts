import type { Clock } from "../types";

/** Nombre de carrés par côté au départ, et juste avant que la photo soit nette. Un premier nombre plus petit rend le jeu plus dur. */
const FIRST = 8;
const LAST = 110;
/** Nombre de paliers entre les deux : assez pour avancer tout le temps, assez peu pour que l'image ne grésille pas */
const STEPS = 26;

/** Temps de jeu écoulé, en ms */
export const elapsedOf = ({ base, since }: Clock, now: number) => base + (since === null ? 0 : Math.max(0, now - since));

/** Où en est la photo, de 0 (gros carrés) à 1 (nette). `duration` en secondes. */
export const progressOf = (clock: Clock, now: number, duration: number) => Math.min(1, elapsedOf(clock, now) / (duration * 1000));

/** Finesse à cet instant : chaque palier multiplie le nombre de carrés par le même facteur, l'œil voit alors un progrès régulier */
export const cellsAt = (progress: number) => (progress >= 1 ? Infinity : FIRST * (LAST / FIRST) ** (Math.floor(progress * STEPS) / STEPS));

/** Dimensions de la grille : des cases carrées, et autant de cases quel que soit le format de la photo */
export function gridOf(cells: number, width: number, height: number) {
  if (cells >= Math.min(width, height)) return { cols: width, rows: height };
  const stretch = Math.sqrt(width / height);
  return { cols: Math.max(1, Math.round(cells * stretch)), rows: Math.max(1, Math.round(cells / stretch)) };
}

/**
 * La couleur moyenne de chaque case (RVBA), calculée à la main : réduite d'un coup par le navigateur,
 * une petite photo donnait des cases voisines identiques, donc des carrés de tailles différentes.
 */
export function mosaic({ data, width, height }: Pick<ImageData, "data" | "width" | "height">, cols: number, rows: number) {
  const out = new Uint8ClampedArray(cols * rows * 4);
  for (let row = 0; row < rows; row++) {
    const top = Math.floor((row * height) / rows);
    const bottom = Math.max(top + 1, Math.floor(((row + 1) * height) / rows));
    for (let col = 0; col < cols; col++) {
      const left = Math.floor((col * width) / cols);
      const right = Math.max(left + 1, Math.floor(((col + 1) * width) / cols));
      let r = 0, g = 0, b = 0;
      for (let y = top; y < bottom; y++) {
        for (let i = (y * width + left) * 4, end = (y * width + right) * 4; i < end; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
      }
      const count = (bottom - top) * (right - left);
      out.set([r / count, g / count, b / count, 255], (row * cols + col) * 4);
    }
  }
  return out;
}
