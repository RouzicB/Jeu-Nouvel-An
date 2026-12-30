import { collageOf, collages, trophee } from "../data/collages";
import { questions } from "../data/questions";
import type { ScrapName } from "../types";
import { slideAt } from "./deck";
import { scrapUrl } from "../components/scrap/Scrap";

/** Gardées ici, sinon le navigateur peut les oublier avant qu'elles servent */
const kept = new Map<ScrapName, HTMLImageElement>();

/** Charge des images avant d'en avoir besoin */
export function preload(names: ScrapName[]) {
  for (const name of names) {
    if (kept.has(name)) continue;
    const image = new Image();
    image.src = scrapUrl(name);
    kept.set(name, image);
  }
}

/** Ce qu'un téléphone affichera aux deux slides suivantes */
export function comingUp(slide: number): ScrapName[] {
  return [slide + 1, slide + 2].flatMap((s): ScrapName[] => {
    const ref = slideAt(s, questions.length);
    const collage = "index" in ref ? collageOf(questions[ref.index].id) : collages.final;
    const images: ScrapName[] = [`fond-${collage.fond}`, `scotch-${collage.scotch}`, ref.kind === "result" ? collage.resultat.src : collage.images[0].src];
    // Personne ne sait encore à qui ira le trophée : tout le monde le charge
    return ref.kind === "final" ? [...images, trophee.src] : images;
  });
}
