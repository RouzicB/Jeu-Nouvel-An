import { randomInt, randomUUID } from "node:crypto";
import { DURATIONS, WAIT } from "../data/site";
import type { Carte, Clock, Player, RoomView, Screen } from "../types";
import { readAvatar } from "../../lib/avatar";
import { slideAt, slideCount } from "./deck";
import { elapsedOf, progressOf } from "./pixels";
import { rank } from "./score";
import { getStore, revisionOf, type Fields } from "./store";
import { announce, nextChange } from "./watch";

/**
 * Règles du jeu, côté serveur. Champs d'une partie :
 * - host           clé de la personne qui présente (elle seule change de slide et juge les réponses)
 * - deck           les photos à deviner, dans l'ordre : [{ id, name }]. Les images, elles, ne passent jamais par ici.
 * - duration       secondes avant qu'une photo soit nette
 * - slide          numéro de la slide en cours
 * - since          heure à laquelle la photo en cours a (re)commencé à se préciser
 * - c:<photo>      temps de jeu déjà écoulé sur cette photo, en ms
 * - t:<photo>      numéro de l'essai en cours : 0, puis un de plus à chaque mauvaise réponse
 * - b:<photo>:<essai>   qui a buzzé et quand : « id:ms ». Ne s'écrit que si le champ est libre : un seul buzz peut gagner.
 * - w:<photo>:<id>    heure à laquelle cette personne, qui s'est trompée, peut rebuzzer
 * - g:<photo>      qui a trouvé, et où en était la photo : { id, progress }
 * - p:<id>         une personne : { name, secret, at }, et { emoji } ou { photo: true } (la photo elle-même est rangée à part)
 * - n:<prénom>     prénom déjà pris → id
 * - rev, at        numéro et heure de la dernière modification
 */
const LIFETIME = 24 * 60 * 60;
/** Un appareil à jour attend la suite au plus ce temps, puis redemande : un Wi-Fi coupé se remarque vite */
const HOLD = 8000;
const MAX_PLAYERS = 60;
const MAX_NAME = 20;
export const MAX_PHOTOS = 100;
export const MAX_ANSWER = 60;
/** Consonnes faciles à lire à voix haute : aucun mot ne peut se former par hasard */
const CODE_LETTERS = "BCDFGHJKLMNPRSTVWXZ";

interface Win {
  id: string;
  progress: number;
}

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
export const tidy = (raw: unknown) => (typeof raw === "string" ? raw.normalize("NFC").replace(/\s+/g, " ").trim() : "");

/** Ce que tout le monde peut voir d'une personne */
const shownAs = (code: string, id: string, { name, emoji, photo }: StoredPlayer): Player => ({
  id,
  name,
  ...(emoji && { emoji }),
  ...(photo && { photo: `/cest-qui/api/salles/${code}/joueurs/${id}/photo` }),
});

async function load(code: string): Promise<Fields> {
  const fields = await getStore().read(code);
  if (!fields?.host) throw new RoomError(404, "Cette partie n'existe pas, ou elle est terminée.");
  return fields;
}

/** Toute modification passe par ici : les appareils en attente sont prévenus aussitôt */
async function change(code: string, set: Fields, remove?: string[]): Promise<Fields> {
  const fields = await getStore().update(code, { ...set, at: String(Date.now()) }, remove);
  announce(code, fields);
  return fields;
}

const deckOf = (fields: Fields) => JSON.parse(fields.deck) as Carte[];
const refOf = (fields: Fields) => slideAt(Number(fields.slide), deckOf(fields).length);

function playersOf(code: string, fields: Fields): Player[] {
  return Object.entries(fields)
    .filter(([key]) => key.startsWith("p:"))
    .map(([key, value]) => ({ id: key.slice(2), stored: JSON.parse(value) as StoredPlayer }))
    .sort((a, b) => a.stored.at - b.stored.at)
    .map(({ id, stored }) => shownAs(code, id, stored));
}

/** Jeton d'un téléphone : « id.secret ». L'id est public, le secret ne sort jamais. */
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

/** Où en est la recherche d'une photo */
function roundOf(fields: Fields, index: number) {
  const attempt = Number(fields[`t:${index}`] ?? 0);
  const buzzAt = (n: number) => {
    const [id, at] = fields[`b:${index}:${n}`]?.split(":") ?? [];
    return id ? { id, at: Number(at) } : null;
  };
  const buzz = buzzAt(attempt);
  const base = Number(fields[`c:${index}`] ?? 0);
  // Un buzz arrête la photo à l'instant où il est arrivé
  const clock: Clock = buzz ? { base: Math.max(base, buzz.at), since: null } : { base, since: Number(fields.since ?? 0) };
  return { turn: `${index}:${attempt}`, attempt, buzz, clock, missed: buzzAt(attempt - 1)?.id ?? null };
}

const blockedUntil = (fields: Fields, index: number, id: string) => Number(fields[`w:${index}:${id}`] ?? 0);

const winOf = (fields: Fields, index: number): Win | null => (fields[`g:${index}`] ? (JSON.parse(fields[`g:${index}`]) as Win) : null);

const standingsOf = (fields: Fields, players: Player[]) =>
  rank(players, deckOf(fields).map((_, i) => winOf(fields, i)?.id).filter((id) => id !== undefined));

function screenOf(fields: Fields, players: Player[]): Screen {
  const deck = deckOf(fields);
  const ref = refOf(fields);
  if (ref.kind === "lobby") return { kind: "lobby" };
  if (ref.kind === "final") return { kind: "final", standings: standingsOf(fields, players) };

  const { id: photo, name } = deck[ref.index];
  const common = { number: ref.index + 1, total: deck.length, photo };
  const { turn, attempt, buzz, clock, missed } = roundOf(fields, ref.index);
  if (ref.kind === "photo") {
    return { kind: "photo", ...common, turn, clock, misses: attempt, missed, buzz: buzz && (players.find((p) => p.id === buzz.id) ?? { id: buzz.id, name: "Quelqu'un" }) };
  }
  const win = winOf(fields, ref.index);
  const winner = players.find((p) => p.id === win?.id) ?? null;
  return { kind: "reveal", ...common, name, winner, progress: win?.progress ?? 0, misses: attempt, standings: standingsOf(fields, players) };
}

function toView(code: string, fields: Fields, token: string | null): RoomView {
  const players = playersOf(code, fields);
  const me = authenticate(code, fields, token);
  const ref = refOf(fields);
  return {
    code,
    rev: revisionOf(fields),
    now: Date.now(),
    slide: Number(fields.slide),
    slideCount: slideCount(deckOf(fields).length),
    duration: Number(fields.duration),
    players,
    screen: screenOf(fields, players),
    me: me && {
      ...me,
      points: standingsOf(fields, players).find((s) => s.id === me.id)!.points,
      blockedUntil: ref.kind === "photo" ? blockedUntil(fields, ref.index, me.id) : 0,
    },
  };
}

/** Ce qui change vraiment à l'écran de cet appareil */
const shownTo = (code: string, fields: Fields, token: string | null) => JSON.stringify({ ...toView(code, fields, token), rev: 0, now: 0 });

function readDeck(raw: unknown): Carte[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new RoomError(400, "Il faut au moins une photo.");
  if (raw.length > MAX_PHOTOS) throw new RoomError(400, `${MAX_PHOTOS} photos maximum.`);
  return raw.map((item: Partial<Carte> | null) => {
    const name = tidy(item?.name).slice(0, MAX_ANSWER);
    if (typeof item?.id !== "string" || !/^[\w-]{1,40}$/.test(item.id) || !name) throw new RoomError(400, "Il manque le nom d'une photo.");
    return { id: item.id, name };
  });
}

export async function createRoom(rawDeck: unknown, rawDuration?: unknown): Promise<{ code: string; hostKey: string }> {
  const deck = readDeck(rawDeck);
  const duration = DURATIONS.find((d) => d === rawDuration) ?? DURATIONS[1];
  const store = getStore();
  const hostKey = randomUUID();
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = Array.from({ length: 4 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
    if (!(await store.claim(code, "host", hostKey))) continue;
    await change(code, { slide: "0", deck: JSON.stringify(deck), duration: String(duration) });
    await store.expire(code, LIFETIME);
    return { code, hostKey };
  }
  throw new RoomError(503, "Impossible de créer la partie, réessaie dans un instant.");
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
  const total = deckOf(fields).length;
  if (!Number.isInteger(slide) || (slide as number) < 0 || (slide as number) >= slideCount(total)) throw new RoomError(400, "Cette slide n'existe pas.");
  const set: Fields = { slide: String(slide) };
  const from = refOf(fields);
  const now = Date.now();
  if (from.kind === "photo") {
    const { buzz, clock } = roundOf(fields, from.index);
    // Quelqu'un a buzzé pendant qu'on passait à la suite : le buzz l'emporte
    if (buzz && (slide as number) > Number(fields.slide)) return toView(code, fields, null);
    set[`c:${from.index}`] = String(elapsedOf(clock, now));
  }
  if (slideAt(slide as number, total).kind === "photo") set.since = String(now);
  return toView(code, await change(code, set), null);
}

/** Buzzer. `turn` : l'essai affiché par le téléphone ; un buzz parti trop tard, pour un essai déjà jugé, ne compte pas. */
export async function buzz(code: string, token: string | null, turn: unknown): Promise<RoomView> {
  const fields = await load(code);
  const now = Date.now();
  const me = authenticate(code, fields, token);
  if (!me) throw new RoomError(401, "Rejoins d'abord la partie.");
  const ref = refOf(fields);
  if (ref.kind !== "photo") throw new RoomError(409, "Trop tard, la réponse est tombée.");
  const round = roundOf(fields, ref.index);
  // Le téléphone bloque déjà son buzzer après une erreur ; ici, c'est pour qui rechargerait la page
  if (turn !== round.turn || now < blockedUntil(fields, ref.index, me.id)) return toView(code, fields, token);

  const field = `b:${round.turn}`;
  const won = await getStore().claim(code, field, `${me.id}:${elapsedOf(round.clock, now)}`);
  if (!won) {
    // Déjà pris. Si c'est par ce téléphone, sa première requête s'est perdue en route : on prévient quand même tout le monde.
    const latest = await load(code);
    if (!latest[field].startsWith(`${me.id}:`)) return toView(code, latest, token);
  }
  return toView(code, await change(code, {}), token);
}

/** Juste ou faux ? Faux : la photo reprend, et tout le monde peut rebuzzer, la personne qui s'est trompée un peu après les autres. Juste : un point, et la réponse à l'écran. */
export async function judge(code: string, hostKey: string | null, turn: unknown, right: unknown): Promise<RoomView> {
  const fields = await load(code);
  requireHost(fields, hostKey);
  const ref = refOf(fields);
  const round = ref.kind === "photo" ? roundOf(fields, ref.index) : null;
  // Déjà jugé : la même demande est arrivée deux fois
  if (ref.kind !== "photo" || !round?.buzz || turn !== round.turn) return toView(code, fields, null);
  if (right === true) {
    const win: Win = { id: round.buzz.id, progress: progressOf({ base: round.buzz.at, since: null }, 0, Number(fields.duration)) };
    return toView(code, await change(code, { [`g:${ref.index}`]: JSON.stringify(win), slide: String(Number(fields.slide) + 1) }), null);
  }
  const now = Date.now();
  const set = {
    [`t:${ref.index}`]: String(round.attempt + 1),
    [`c:${ref.index}`]: String(round.clock.base),
    [`w:${ref.index}:${round.buzz.id}`]: String(now + WAIT * 1000),
    since: String(now),
  };
  return toView(code, await change(code, set, [`g:${ref.index}`]), null);
}

/** Revient sur le dernier « faux » : la personne a de nouveau la parole */
export async function reconsider(code: string, hostKey: string | null, turn: unknown): Promise<RoomView> {
  const fields = await load(code);
  requireHost(fields, hostKey);
  const ref = refOf(fields);
  const round = ref.kind === "photo" ? roundOf(fields, ref.index) : null;
  if (ref.kind !== "photo" || !round || round.buzz || round.attempt === 0 || turn !== round.turn) return toView(code, fields, null);
  const set = { [`t:${ref.index}`]: String(round.attempt - 1), [`c:${ref.index}`]: String(elapsedOf(round.clock, Date.now())) };
  return toView(code, await change(code, set), null);
}

/** `rawAvatar` : un émoji ou une photo (voir avatar.ts), facultatif */
export async function join(code: string, rawName: unknown, rawAvatar?: unknown): Promise<{ token: string; view: RoomView }> {
  const fields = await load(code);
  const name = tidy(rawName);
  if (!name) throw new RoomError(400, "Il nous faut un prénom.");
  if (name.length > MAX_NAME) throw new RoomError(400, `${MAX_NAME} caractères maximum.`);
  const avatar = rawAvatar ? readAvatar(String(rawAvatar)) : null;
  if (rawAvatar && !avatar) throw new RoomError(400, "Cette photo ne passe pas. Essaie une autre image, ou un émoji.");
  if (playersOf(code, fields).length >= MAX_PLAYERS) throw new RoomError(409, "La partie est complète.");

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

/** La photo de profil d'une personne, un JPEG en base64 */
export const photoOf = (code: string, id: string): Promise<string | null> => getStore().photo(code, id);

/** Retire quelqu'un de la partie (doublon, prénom douteux) : ses points partent avec */
export async function kick(code: string, hostKey: string | null, id: unknown): Promise<RoomView> {
  const fields = await load(code);
  requireHost(fields, hostKey);
  const stored = typeof id === "string" ? fields[`p:${id}`] : undefined;
  if (!stored) return toView(code, fields, null);
  const { name, photo } = JSON.parse(stored) as StoredPlayer;
  if (photo) await getStore().forgetPhoto(code, id as string);
  return toView(code, await change(code, {}, [`p:${id}`, nameKey(name)]), null);
}
