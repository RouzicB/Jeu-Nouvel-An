import { questions } from "@/app/data/questions";
import { situations } from "@/app/data/remarks";
import { pick, remarksFor } from "@/app/lib/remarks";
import { rank, validVotes, winnersOf, type Votes } from "@/app/lib/tally";
import { fr, joinNames } from "@/app/lib/typo";

const players = ["Alice", "Bob", "Chloé", "David"].map((name) => ({ id: name[0], name }));
const question = { id: "q", text: "Qui ?", prize: "Prix", remarks: ["Bravo {nom}, {tu gagnes|vous gagnez}."] };
const run = (raw: Votes) => {
  const votes = validVotes(players, raw);
  const ranking = rank(players, votes);
  return remarksFor({ question, votes, ranking, winners: ranking.length ? winnersOf(ranking) : [], code: "BCDF" });
};
/** Les listes sont écrites avec des espaces ordinaires, le résultat avec des insécables */
const among = (list: readonly string[]) => list.map(fr);

test("la blague de la question reçoit le prénom élu", () => {
  expect(run({ A: "B", C: "B", D: "B", B: "A" }).remark).toBe("Bravo Bob, tu gagnes.");
});

test("aucun vote", () => {
  const { remark, aside } = run({});
  expect(among(situations.empty)).toContain(remark);
  expect(aside).toBeNull();
});

test("égalité : la blague de la question vise tous les ex æquo, au pluriel", () => {
  const { remark, aside } = run({ A: "B", B: "A" });
  expect(remark).toBe("Bravo Alice et Bob, vous gagnez.");
  expect(among(situations.tie)).toContain(aside);
  expect(run({ A: "B", B: "C", C: "A" }).remark).toBe("Bravo Alice, Bob et Chloé, vous gagnez.");
});

test.each(questions.flatMap((q) => q.remarks))("s'écrit pour une ou plusieurs personnes : %s", (joke) => {
  const say = (...winners: typeof players) =>
    remarksFor({ question: { ...question, remarks: [joke] }, votes: { A: "B" }, ranking: winners.map((w) => ({ ...w, votes: 1 })), winners, code: "B" }).remark;
  expect(say(players[0])).toContain("Alice");
  expect(say(players[0], players[1])).toContain("Alice et Bob");
  // Aucune accolade oubliée ou mal fermée
  expect(say(players[0]) + say(players[0], players[1])).not.toMatch(/[{}|]/);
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
  expect(remarksFor({ question, votes: { x: "x" }, ranking: [{ ...winner, votes: 1 }], winners: [winner], code: "B" }).remark).toBe("Bravo $&, tu gagnes.");
});

test("tirage stable et énumération", () => {
  expect(pick(["a", "b", "c"], "graine")).toBe(pick(["a", "b", "c"], "graine"));
  expect(joinNames(["A", "B", "C"])).toBe("A, B et C");
  expect(joinNames(["A", "B", "C", "D", "E"])).toBe("A, B, C et 2\u00a0autres");
});
