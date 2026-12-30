import { randomInt, randomUUID } from "node:crypto";
import { questions } from "../data/questions";
import type { Player, RoomView, Screen } from "../types";
import { readAvatar } from "./avatar";
import { slideAt, slideCount } from "./deck";
import { remarksFor } from "./remarks";
import { getStore, revisionOf, type Fields } from "./store";
import { rank, validVotes, winnersOf, type Votes } from "./tally";
import { fr, joinNames } from "./typo";
import { announce, nextChange } from "./watch";

/**
 * Règles du jeu, côté serveur. Champs d'une soirée :
 * - host           clé de la personne qui présente (elle seule change de slide)
 * - slide          numéro de la slide en cours
 * - p:<id>         une personne : { name, secret, at }, et { emoji } ou { photo: true } (la photo elle-même est rangée à part)
 * - n:<prénom>     prénom déjà pris → id
 * - v:<question>:<id>   son vote → id de la personne désignée
 * - rev, at       numéro et heure de la dernière modification
 */
const LIFETIME = 24 * 60 * 60;
/** Un appareil à jour attend la suite au plus ce temps, puis redemande : un Wi-Fi coupé se remarque vite */
const HOLD = 8000;
const MAX_PLAYERS = 60;
const MAX_NAME = 20;
/** Consonnes faciles à lire à voix haute : aucun mot ne peut se former par hasard */
const CODE_LETTERS = "BCDFGHJKLMNPRSTVWXZ";
const COUNT = slideCount(questions.length);

/** Refus attendu : le message est montré tel quel à la personne */
export class RoomError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

interface StoredPlayer {
  name: string;
  secret: string;
  at: number;
  emoji?: string;
  photo?: true;
}

const shortId = () => randomUUID().slice(0, 8);
const nameKey = (name: string) => `n:${name.toLocaleLowerCase("fr")}`;

/** Ce que tout le monde peut voir d'une personne */
const shownAs = (code: string, id: string, { name, emoji, photo }: StoredPlayer): Player => ({
  id,
  name,
  ...(emoji && { emoji }),
  ...(photo && { photo: `/api/salles/${code}/joueurs/${id}/photo` }),
});

async function load(code: string): Promise<Fields> {
  const fields = await getStore().read(code);
  if (!fields?.host) throw new RoomError(404, "Cette soirée n'existe pas, ou elle est terminée.");
  return fields;
}

/** Toute modification passe par ici : les appareils en attente sont prévenus aussitôt */
async function change(code: string, set: Fields, remove?: string[]): Promise<Fields> {
  const fields = await getStore().update(code, { ...set, at: String(Date.now()) }, remove);
  announce(code, fields);
  return fields;
}

function playersOf(code: string, fields: Fields): Player[] {
  return Object.entries(fields)
    .filter(([key]) => key.startsWith("p:"))
    .map(([key, value]) => ({ id: key.slice(2), stored: JSON.parse(value) as StoredPlayer }))
    .sort((a, b) => a.stored.at - b.stored.at)
    .map(({ id, stored }) => shownAs(code, id, stored));
}

function votesOf(fields: Fields, questionId: string): Votes {
  const prefix = `v:${questionId}:`;
  return Object.fromEntries(
    Object.entries(fields)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, target]) => [key.slice(prefix.length), target]),
  );
}

/** Jeton d'un téléphone : « id.secret ». L'id est public (il sert à voter pour quelqu'un), le secret ne sort jamais. */
function authenticate(code: string, fields: Fields, token: string | null): Player | null {
  const [id, secret] = token?.split(".") ?? [];
  const stored = id && fields[`p:${id}`];
  if (!stored) return null;
  const player = JSON.parse(stored) as StoredPlayer;
  return player.secret === secret ? shownAs(code, id, player) : null;
}

function requireHost(fields: Fields, key: string | null) {
  if (key !== fields.host) throw new RoomError(403, "Seul l'écran qui présente peut faire ça.");
}

function outcome(code: string, fields: Fields, players: Player[], index: number) {
  const question = questions[index];
  const votes = validVotes(players, votesOf(fields, question.id));
  const ranking = rank(players, votes);
  const winners = ranking.length > 0 ? winnersOf(ranking) : [];
  return { question, votes, ranking, winners, code };
}

function screenOf(code: string, fields: Fields, players: Player[]): Screen {
  const ref = slideAt(Number(fields.slide), questions.length);
  if (ref.kind === "lobby") return { kind: "lobby" };

  if (ref.kind === "final") {
    const results = questions.map((_, i) => outcome(code, fields, players, i)).filter((r) => r.winners.length > 0);
    const titles = players.map((p) => ({ ...p, count: results.filter((r) => r.winners.some((w) => w.id === p.id)).length }));
    const best = Math.max(0, ...titles.map((t) => t.count));
    const champions = titles.filter((t) => t.count === best);
    return {
      kind: "final",
      prizes: results.map((r) => ({ prize: fr(r.question.prize), names: joinNames(r.winners.map((w) => w.name)) })),
      champions: best > 0 ? { ids: champions.map((c) => c.id), names: joinNames(champions.map((c) => c.name)), count: best } : null,
    };
  }

  const result = outcome(code, fields, players, ref.index);
  const cast = Object.keys(result.votes).length;
  const common = { id: result.question.id, number: ref.index + 1, total: questions.length, text: fr(result.question.text) };
  if (ref.kind === "question") return { kind: "question", ...common, voted: cast };
  return { kind: "result", ...common, ranking: result.ranking, votes: cast, winners: result.winners, ...remarksFor(result) };
}

function toView(code: string, fields: Fields, token: string | null): RoomView {
  const players = playersOf(code, fields);
  const me = authenticate(code, fields, token);
  const slide = Number(fields.slide);
  const ref = slideAt(slide, questions.length);
  const vote = me && "index" in ref ? (fields[`v:${questions[ref.index].id}:${me.id}`] ?? null) : null;
  return {
    code,
    rev: revisionOf(fields),
    slide,
    slideCount: COUNT,
    players,
    screen: screenOf(code, fields, players),
    me: me && { ...me, vote: players.some((p) => p.id === vote) ? vote : null },
  };
}

/** Ce qui change vraiment pour cet appareil : un téléphone n'affiche pas le nombre de votes, inutile de le réveiller à chacun */
function shownTo(code: string, fields: Fields, token: string | null): string {
  const { screen, ...rest } = toView(code, fields, token);
  return JSON.stringify({ ...rest, rev: 0, screen: token && screen.kind === "question" ? { ...screen, voted: 0 } : screen });
}

export async function createRoom(): Promise<{ code: string; hostKey: string }> {
  const store = getStore();
  const hostKey = randomUUID();
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
    if (!(await store.claim(code, "host", hostKey))) continue;
    await change(code, { slide: "0" });
    await store.expire(code, LIFETIME);
    return { code, hostKey };
  }
  throw new RoomError(503, "Impossible de créer la soirée, réessaie dans un instant.");
}

/** `since` : la modification que l'appareil affiche déjà. S'il est à jour, la réponse part au prochain changement. */
export async function getView(code: string, token: string | null, since?: number, signal?: AbortSignal): Promise<RoomView> {
  const fields = await load(code);
  if (since !== revisionOf(fields)) return toView(code, fields, token);
  const shown = shownTo(code, fields, token);
  const next = await nextChange(code, fields, (f) => shownTo(code, f, token) !== shown, HOLD, signal);
  return toView(code, next ?? fields, token);
}

export async function setSlide(code: string, hostKey: string | null, slide: unknown): Promise<RoomView> {
  const fields = await load(code);
  requireHost(fields, hostKey);
  if (!Number.isInteger(slide) || (slide as number) < 0 || (slide as number) >= COUNT) throw new RoomError(400, "Cette slide n'existe pas.");
  return toView(code, await change(code, { slide: String(slide) }), null);
}

/** `rawAvatar` : un émoji ou une photo (voir avatar.ts), facultatif */
export async function join(code: string, rawName: unknown, rawAvatar?: unknown): Promise<{ token: string; view: RoomView }> {
  const fields = await load(code);
  const name = typeof rawName === "string" ? rawName.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (!name) throw new RoomError(400, "Il nous faut un prénom.");
  if (name.length > MAX_NAME) throw new RoomError(400, `${MAX_NAME} caractères maximum.`);
  const avatar = rawAvatar ? readAvatar(String(rawAvatar)) : null;
  if (rawAvatar && !avatar) throw new RoomError(400, "Cette photo ne passe pas. Essaie une autre image, ou un émoji.");
  if (playersOf(code, fields).length >= MAX_PLAYERS) throw new RoomError(409, "La soirée est complète.");

  const id = shortId();
  if (!(await getStore().claim(code, nameKey(name), id))) throw new RoomError(409, "Ce prénom est déjà pris. Ajoute une initiale.");
  const player: StoredPlayer = { name, secret: randomUUID(), at: Date.now() };
  if (avatar && "emoji" in avatar) player.emoji = avatar.emoji;
  if (avatar && "jpeg" in avatar) {
    // Avant l'annonce : quand la télé demande la photo, elle est là
    await getStore().savePhoto(code, id, avatar.jpeg, LIFETIME);
    player.photo = true;
  }
  const token = `${id}.${player.secret}`;
  return { token, view: toView(code, await change(code, { [`p:${id}`]: JSON.stringify(player) }), token) };
}

/** La photo d'une personne, un JPEG en base64 */
export const photoOf = (code: string, id: string): Promise<string | null> => getStore().photo(code, id);

/** Retire quelqu'un de la partie (doublon, prénom douteux) : ses votes et les votes reçus ne comptent plus */
export async function kick(code: string, hostKey: string | null, id: unknown): Promise<RoomView> {
  const fields = await load(code);
  requireHost(fields, hostKey);
  const stored = typeof id === "string" ? fields[`p:${id}`] : undefined;
  if (!stored) return toView(code, fields, null);
  const { name, photo } = JSON.parse(stored) as StoredPlayer;
  if (photo) await getStore().forgetPhoto(code, id as string);
  return toView(code, await change(code, {}, [`p:${id}`, nameKey(name)]), null);
}

/** Vote ouvert seulement pendant la slide de la question ; on peut changer d'avis jusqu'au résultat */
export async function vote(code: string, token: string | null, target: unknown): Promise<RoomView> {
  const fields = await load(code);
  const me = authenticate(code, fields, token);
  if (!me) throw new RoomError(401, "Rejoins d'abord la soirée.");
  const ref = slideAt(Number(fields.slide), questions.length);
  if (ref.kind !== "question") throw new RoomError(409, "Trop tard, le vote est fermé.");
  if (typeof target !== "string" || !fields[`p:${target}`]) throw new RoomError(400, "Cette personne n'est plus dans la partie.");
  return toView(code, await change(code, { [`v:${questions[ref.index].id}:${me.id}`]: target }), token);
}
