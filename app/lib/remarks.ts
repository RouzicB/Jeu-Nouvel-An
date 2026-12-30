import { situations } from "../data/remarks";
import type { Player, Question, Score } from "../types";
import type { Votes } from "./tally";
import { fr, joinNames } from "./typo";

/** Tirage stable : la même soirée redonne la même blague si on revient sur la slide ou si on recharge la page */
export function pick(list: readonly string[], seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return list[hash % list.length];
}

/** « {dort|dorment} » : la première forme pour une personne, la seconde pour plusieurs */
const accord = (s: string, several: boolean) => s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, one: string, many: string) => (several ? many : one));

interface Outcome {
  question: Question;
  ranking: readonly Score[];
  winners: readonly Player[];
  /** Votes déjà filtrés (validVotes) */
  votes: Votes;
  /** Code de la soirée */
  code: string;
}

/** La blague de la slide de résultat, et un éventuel commentaire en plus sur la tournure du vote */
export function remarksFor({ question, ranking, winners, votes, code }: Outcome): { remark: string; aside: string | null } {
  const seed = `${code}-${question.id}`;
  const tie = winners.length > 1;
  const say = (list: readonly string[]) =>
    // Remplacement par fonction : un prénom contenant « $& » resterait intact
    fr(accord(pick(list, seed), tie)).replaceAll("{nom}", () => joinNames(winners.map((w) => w.name)));

  const cast = Object.keys(votes).length;
  if (cast === 0) return { remark: say(situations.empty), aside: null };

  // À égalité, la blague vise tous les ex æquo
  const remark = say(question.remarks);
  const self = Object.entries(votes).some(([from, to]) => from === to);
  const unanimous = ranking.length === 1 && cast >= 3;
  const close = !tie && ranking.length > 1 && ranking[0].votes - ranking[1].votes === 1;
  const aside = unanimous ? situations.unanimous : tie ? situations.tie : self ? situations.self : close ? situations.close : null;
  return { remark, aside: aside && say(aside) };
}
