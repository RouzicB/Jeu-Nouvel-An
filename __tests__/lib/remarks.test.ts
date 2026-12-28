import { situations } from "@/app/data/remarks";
import { pick, remarksFor } from "@/app/lib/remarks";
import { rank, validVotes, winnersOf, type Votes } from "@/app/lib/tally";
import { fr, joinNames } from "@/app/lib/typo";

const players = ["Alice", "Bob", "Chloé", "David"].map((name) => ({ id: name[0], name }));
const question = { id: "q", text: "Qui ?", prize: "Prix", remarks: ["Bravo {nom}."] };
const run = (raw: Votes) => {
  const votes = validVotes(players, raw);
  const ranking = rank(players, votes);
  return remarksFor({ question, votes, ranking, winners: ranking.length ? winnersOf(ranking) : [], code: "BCDF" });
};
/** Les listes sont écrites avec des espaces ordinaires, le résultat avec des insécables */
const among = (list: readonly string[]) => list.map(fr);

test("la blague de la question reçoit le prénom élu", () => {
  expect(run({ A: "B", C: "B", D: "B", B: "A" }).remark).toBe("Bravo Bob.");
});

test("aucun vote", () => {
  const { remark, aside } = run({});
  expect(among(situations.empty)).toContain(remark);
  expect(aside).toBeNull();
});

test("égalité : les deux prénoms sont cités", () => {
  expect(run({ A: "B", B: "A" }).remark).toContain("Alice et Bob");
});

test("commentaires : unanimité, vote pour soi, une voix d'écart", () => {
  expect(among(situations.unanimous)).toContain(run({ A: "B", C: "B", D: "B" }).aside);
  expect(among(situations.self)).toContain(run({ A: "A", B: "A", C: "B" }).aside);
  expect(among(situations.close)).toContain(run({ A: "B", C: "B", B: "D" }).aside);
});

test("les votes de et pour une personne retirée ne comptent pas", () => {
  expect(rank(players, { A: "parti", parti: "B", C: "B" })).toEqual([{ id: "B", name: "Bob", votes: 1 }]);
});

test("un prénom avec des caractères spéciaux reste intact", () => {
  const winner = { id: "x", name: "$&" };
  expect(remarksFor({ question, votes: { x: "x" }, ranking: [{ ...winner, votes: 1 }], winners: [winner], code: "B" }).remark).toBe("Bravo $&.");
});

test("tirage stable et énumération", () => {
  expect(pick(["a", "b", "c"], "graine")).toBe(pick(["a", "b", "c"], "graine"));
  expect(joinNames(["A", "B", "C"])).toBe("A, B et C");
  expect(joinNames(["A", "B", "C", "D", "E"])).toBe("A, B, C et 2\u00a0autres");
});
