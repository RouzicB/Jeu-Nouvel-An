import { remarks } from "@/app/cest-qui/data/remarks";
import { remarkOf } from "@/app/cest-qui/lib/remarks";
import { fr } from "@/app/cest-qui/lib/typo";

const reveal = { kind: "reveal", number: 1, total: 3, photo: "x", name: "Fry", standings: [] } as const;
const alice = { id: "a", name: "Alice" };

test.each([
  ["flash", { winner: alice, progress: 0.1, misses: 0 }],
  ["found", { winner: alice, progress: 0.5, misses: 2 }],
  ["late", { winner: alice, progress: 1, misses: 0 }],
  ["nobody", { winner: null, progress: 0, misses: 0 }],
  ["missed", { winner: null, progress: 0, misses: 2 }],
] as const)("la blague suit la façon de trouver : %s", (kind, outcome) => {
  const remark = remarkOf({ ...reveal, ...outcome }, "BCDF");
  expect(remarks[kind].map(fr)).toContain(remark);
  // Recharger la page redonne la même
  expect(remarkOf({ ...reveal, ...outcome }, "BCDF")).toBe(remark);
});
