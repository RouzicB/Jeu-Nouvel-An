import { existsSync } from "node:fs";
import { join } from "node:path";
import { collages } from "@/app/data/collages";
import { formes } from "@/app/data/formes";
import { questions } from "@/app/data/questions";
import sizes from "@/app/data/scrap-sizes.json";
import type { Place } from "@/app/types";

test("chaque question a son collage", () => {
  for (const { id } of questions) expect(collages).toHaveProperty(id);
});

test("les légendes tiennent sous les photos", () => {
  for (const { forme, images, resultat } of Object.values(collages)) {
    images.forEach(({ legende = "" }, i) => {
      const place: Place = formes[forme][i];
      expect(legende.length).toBeLessThanOrEqual(place.cadre === "polaroid" && place.w < 16 ? 18 : 26);
    });
    expect((resultat.legende ?? "").length).toBeLessThanOrEqual(26);
  }
});

test("chaque image a sa place dans la mise en page", () => {
  for (const { forme, images } of Object.values(collages)) expect(images.length).toBeLessThanOrEqual(formes[forme].length);
});

test("chaque image déclarée existe dans public/scrap", () => {
  // Les images animées ont aussi une version fixe
  const files = Object.entries(sizes).flatMap(([name, [, , anime]]) => (anime ? [name, `${name}-fixe`] : [name]));
  const missing = files.filter((name) => !existsSync(join(process.cwd(), "public/scrap", `${name}.webp`)));
  expect(missing).toEqual([]);
});
