import { emojis } from "@/app/data/emojis";
import { palette } from "@/app/data/palette";
import { readAvatar } from "@/app/lib/avatar";

test("treize émojis proposés, tous valables et différents", () => {
  expect(new Set(emojis).size).toBe(13);
  emojis.forEach((e) => expect(readAvatar(e)).toEqual({ emoji: e }));
});

test("palette : chaque émoji est valable et n'y est qu'une fois", () => {
  const all = palette.flatMap((p) => p.emojis);
  expect(all.length).toBeGreaterThan(1000);
  expect(new Set(all).size).toBe(all.length);
  expect(all.filter((e) => !readAvatar(e))).toEqual([]);
  // Ceux de la grille en viennent, écrits pareil : ils s'y allument aussi
  expect(emojis.filter((e) => !all.includes(e))).toEqual([]);
});

test("un émoji composé reste entier", () => {
  for (const emoji of ["👩🏽‍🚀", "👨‍👩‍👧‍👦", "🏳️‍🌈", "❤️", "🇫🇷", "🏴󠁧󠁢󠁥󠁮󠁧󠁿"]) expect(readAvatar(emoji)).toEqual({ emoji });
});

test("deux émojis, une lettre ou du texte : refusés", () => {
  for (const bad of ["🦆🧀", "🦆 coin", "A", "12", " "]) expect(readAvatar(bad)).toBeNull();
});
