import { slideAt, slideCount } from "@/app/cest-qui/lib/deck";

test("accueil, puis photo et réponse en alternance, puis podium", () => {
  expect(Array.from({ length: slideCount(2) }, (_, i) => slideAt(i, 2))).toEqual([
    { kind: "lobby" },
    { kind: "photo", index: 0 },
    { kind: "reveal", index: 0 },
    { kind: "photo", index: 1 },
    { kind: "reveal", index: 1 },
    { kind: "final" },
  ]);
});
