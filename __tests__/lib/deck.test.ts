import { slideAt, slideCount, collageIdOf } from "@/app/lib/deck";

test("les slides alternent question et résultat, entre l'accueil et le palmarès", () => {
  const kinds = Array.from({ length: slideCount(2) }, (_, i) => slideAt(i, 2));
  expect(kinds).toEqual([
    { kind: "lobby" },
    { kind: "question", index: 0 },
    { kind: "result", index: 0 },
    { kind: "question", index: 1 },
    { kind: "result", index: 1 },
    { kind: "final" },
  ]);
});

test("une question et son résultat ont le même collage", () => {
  const common = { id: "gps", number: 1, total: 9, text: "" };
  expect(collageIdOf({ kind: "question", ...common, voted: 0 })).toBe("gps");
  expect(collageIdOf({ kind: "result", ...common, ranking: [], votes: 0, winners: [], remark: "", aside: null })).toBe("gps");
  expect(collageIdOf({ kind: "lobby" })).toBe("accueil");
});
