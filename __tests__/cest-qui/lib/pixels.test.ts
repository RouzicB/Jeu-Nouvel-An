import { cellsAt, elapsedOf, gridOf, mosaic, progressOf } from "@/app/cest-qui/lib/pixels";

test("la photo part de huit carrés par côté, ne recule jamais, et finit nette", () => {
  const steps = Array.from({ length: 101 }, (_, i) => cellsAt(i / 100));
  expect(steps[0]).toBe(8);
  steps.reduce((before, now) => {
    expect(now).toBeGreaterThanOrEqual(before);
    return now;
  });
  expect(steps[99]).toBeLessThan(120);
  expect(steps[100]).toBe(Infinity);
});

test("grille : cases carrées quel que soit le format, et taille réelle à la fin", () => {
  expect(gridOf(4, 800, 800)).toEqual({ cols: 4, rows: 4 });
  const { cols, rows } = gridOf(20, 1600, 900);
  expect(cols / rows).toBeCloseTo(16 / 9, 1);
  expect(gridOf(4, 3000, 100).rows).toBe(1);
  expect(gridOf(Infinity, 1600, 900)).toEqual({ cols: 1600, rows: 900 });
  // Une toute petite image n'est jamais agrandie
  expect(gridOf(110, 90, 60)).toEqual({ cols: 90, rows: 60 });
});

test("le temps s'arrête en pause, et la montre du serveur ne peut pas le faire reculer", () => {
  expect(elapsedOf({ base: 3000, since: null }, 99_999)).toBe(3000);
  expect(elapsedOf({ base: 3000, since: 10_000 }, 12_000)).toBe(5000);
  expect(elapsedOf({ base: 3000, since: 10_000 }, 9_000)).toBe(3000);
  expect(progressOf({ base: 0, since: 0 }, 90_000, 45)).toBe(1);
});

test("mosaïque : chaque case a la couleur moyenne de sa zone, sans mordre sur la voisine", () => {
  // Quatre colonnes de 2 pixels, chacune d'un gris différent, sur 3 lignes
  const greys = [0, 0, 80, 80, 160, 160, 240, 240];
  const data = new Uint8ClampedArray(Array.from({ length: 3 }, () => greys.flatMap((v) => [v, v, v, 255])).flat());
  const reds = (cols: number, rows: number) => [...mosaic({ data, width: 8, height: 3 }, cols, rows)].filter((_, i) => i % 4 === 0);
  expect(reds(4, 1)).toEqual([0, 80, 160, 240]);
  expect(reds(2, 1)).toEqual([40, 200]);
  // Taille qui ne tombe pas juste : toutes les cases sont remplies
  expect(reds(3, 2)).toHaveLength(6);
  expect([...mosaic({ data, width: 8, height: 3 }, 3, 2)].filter((_, i) => i % 4 === 3)).toEqual(Array(6).fill(255));
});
