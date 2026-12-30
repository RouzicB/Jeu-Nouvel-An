/** @jest-environment node */
import { buzz, createRoom, getView, join, judge, kick, photoOf, reconsider, setSlide } from "@/app/cest-qui/lib/room";
import type { RoomView } from "@/app/cest-qui/types";

const deck = [
  { id: "p1", name: "Emma Watson" },
  { id: "p2", name: "Omar Sy" },
];

/** La photo devient nette en 30 s */
async function party(...names: string[]) {
  const { code, hostKey } = await createRoom(deck, 30);
  const guests = [];
  for (const name of names) {
    const { token, view } = await join(code, name);
    guests.push({ token, id: view.me!.id });
  }
  return { code, hostKey, guests };
}

const photo = ({ screen }: RoomView) => {
  if (screen.kind !== "photo") throw new Error(`slide ${screen.kind}`);
  return screen;
};

beforeEach(() => jest.useFakeTimers({ now: 1_000_000, doNotFake: ["setImmediate", "nextTick"] }));
afterEach(() => jest.useRealTimers());

test("une photo complète : buzz, réponse juste, un point, podium", async () => {
  const { code, hostKey, guests: [alice, bob] } = await party("Alice", "Bob");
  const { turn } = photo(await setSlide(code, hostKey, 1));
  jest.advanceTimersByTime(7_000);
  const { screen } = await buzz(code, bob.token, turn);
  expect(screen).toMatchObject({ kind: "photo", buzz: { id: bob.id, name: "Bob" }, clock: { base: 7_000, since: null } });

  // Le temps de répondre ne compte pas
  jest.advanceTimersByTime(20_000);
  const result = await judge(code, hostKey, turn, true);
  expect(result.slide).toBe(2);
  expect(result.screen).toMatchObject({ kind: "reveal", name: "Emma Watson", winner: { id: bob.id }, progress: 7 / 30 });
  expect((await getView(code, bob.token)).me?.points).toBe(1);

  const { screen: final } = await setSlide(code, hostKey, 5);
  expect(final.kind === "final" && final.standings.map((s) => [s.id, s.points, s.rank])).toEqual([[bob.id, 1, 1], [alice.id, 0, 2]]);
});

test("trente buzz en même temps : un seul gagne, et tout le monde voit le même", async () => {
  const { code, hostKey, guests } = await party(...Array.from({ length: 30 }, (_, i) => `Invité ${i}`));
  const { turn } = photo(await setSlide(code, hostKey, 1));
  const seen = await Promise.all(guests.map((g) => buzz(code, g.token, turn)));
  expect(new Set(seen.map((v) => photo(v).buzz?.id)).size).toBe(1);
  // Plus personne ne peut prendre la parole ensuite
  const holder = photo(seen[0]).buzz!.id;
  const other = guests.find((g) => g.id !== holder)!;
  expect(photo(await buzz(code, other.token, turn)).buzz?.id).toBe(holder);
});

test("mauvaise réponse : la photo reprend où elle était, et tout le monde peut rebuzzer", async () => {
  const { code, hostKey, guests: [alice, bob] } = await party("Alice", "Bob");
  const first = photo(await setSlide(code, hostKey, 1)).turn;
  jest.advanceTimersByTime(4_000);
  await buzz(code, alice.token, first);
  jest.advanceTimersByTime(10_000);
  const again = photo(await judge(code, hostKey, first, false));
  expect(again).toMatchObject({ buzz: null, misses: 1, missed: alice.id, clock: { base: 4_000, since: Date.now() } });
  expect(again.turn).not.toBe(first);

  // Un buzz parti avant le verdict arrive trop tard : il ne compte pas pour l'essai suivant
  expect(photo(await buzz(code, bob.token, first)).buzz).toBeNull();
  // Une deuxième chance, y compris pour la personne qui vient de se tromper, mais 3 secondes plus tard
  const { me } = await getView(code, alice.token);
  expect(me?.blockedUntil).toBe(Date.now() + 3_000);
  jest.advanceTimersByTime(2_999);
  expect(photo(await buzz(code, alice.token, again.turn)).buzz).toBeNull();
  jest.advanceTimersByTime(1);
  expect(photo(await buzz(code, alice.token, again.turn)).buzz?.id).toBe(alice.id);
  const third = photo(await judge(code, hostKey, again.turn, false));
  expect(third).toMatchObject({ misses: 2, missed: alice.id });
  expect(photo(await buzz(code, bob.token, third.turn)).buzz?.id).toBe(bob.id);
});

test("l'attente ne touche que la personne qui s'est trompée, et seulement sur cette photo", async () => {
  const { code, hostKey, guests: [alice, bob] } = await party("Alice", "Bob");
  const { turn } = photo(await setSlide(code, hostKey, 1));
  await buzz(code, alice.token, turn);
  const second = photo(await judge(code, hostKey, turn, false)).turn;
  expect((await getView(code, bob.token)).me?.blockedUntil).toBe(0);
  // Bob buzze aussitôt et se trompe aussi : Alice n'y gagne pas une seconde
  expect(photo(await buzz(code, bob.token, second)).buzz?.id).toBe(bob.id);
  jest.advanceTimersByTime(1_000);
  const third = photo(await judge(code, hostKey, second, false)).turn;
  expect(photo(await buzz(code, alice.token, third)).buzz).toBeNull();

  const next = photo(await setSlide(code, hostKey, 3)).turn;
  expect((await getView(code, alice.token)).me?.blockedUntil).toBe(0);
  expect(photo(await buzz(code, alice.token, next)).buzz?.id).toBe(alice.id);
});

test("la même demande reçue deux fois ne compte qu'une fois", async () => {
  const { code, hostKey, guests: [alice, bob] } = await party("Alice", "Bob");
  const { turn } = photo(await setSlide(code, hostKey, 1));
  await buzz(code, alice.token, turn);
  await buzz(code, alice.token, turn);
  const second = photo(await judge(code, hostKey, turn, false)).turn;
  await buzz(code, bob.token, second);
  // Le « faux » d'Alice, renvoyé par un Wi-Fi hésitant, ne doit pas tomber sur Bob
  expect(photo(await judge(code, hostKey, turn, false))).toMatchObject({ buzz: { id: bob.id }, misses: 1, missed: alice.id });
  await judge(code, hostKey, second, true);
  expect((await judge(code, hostKey, second, true)).slide).toBe(2);
});

test("se raviser : annuler un « faux », ou revenir sur un « juste »", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  const { turn } = photo(await setSlide(code, hostKey, 1));
  await buzz(code, alice.token, turn);
  const next = photo(await judge(code, hostKey, turn, false)).turn;
  jest.advanceTimersByTime(12_000);
  expect(photo(await reconsider(code, hostKey, next))).toMatchObject({ turn, buzz: { id: alice.id }, misses: 0, missed: null });
  expect((await judge(code, hostKey, turn, true)).screen).toMatchObject({ winner: { id: alice.id }, progress: 0 });

  expect(photo(await setSlide(code, hostKey, 1)).buzz?.id).toBe(alice.id);
  await judge(code, hostKey, turn, false);
  expect((await setSlide(code, hostKey, 2)).screen).toMatchObject({ winner: null, misses: 1 });
});

test("passer à la réponse quand quelqu'un vient de buzzer : le buzz l'emporte", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  const { turn } = photo(await setSlide(code, hostKey, 1));
  await buzz(code, alice.token, turn);
  expect((await setSlide(code, hostKey, 2)).slide).toBe(1);
});

test("revenir sur une photo sans réponse la reprend où elle en était", async () => {
  const { code, hostKey } = await party("Alice");
  await setSlide(code, hostKey, 1);
  jest.advanceTimersByTime(6_000);
  await setSlide(code, hostKey, 2);
  jest.advanceTimersByTime(60_000);
  expect(photo(await setSlide(code, hostKey, 1)).clock).toEqual({ base: 6_000, since: Date.now() });
});

test("buzz refusé hors d'une photo, ou sans avoir rejoint", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  await expect(buzz(code, alice.token, "0:0")).rejects.toMatchObject({ status: 409 });
  const { turn } = photo(await setSlide(code, hostKey, 1));
  await expect(buzz(code, null, turn)).rejects.toMatchObject({ status: 401 });
  await expect(buzz(code, `${alice.id}.faux`, turn)).rejects.toMatchObject({ status: 401 });
});

test("ni les réponses ni les secrets ne circulent avant l'heure", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  await setSlide(code, hostKey, 1);
  const seen = JSON.stringify(await getView(code, alice.token));
  for (const secret of ["Emma", "Omar", hostKey, alice.token.split(".")[1]]) expect(seen).not.toContain(secret);
  const { screen } = await setSlide(code, hostKey, 2);
  expect(JSON.stringify(screen)).toContain("Emma Watson");
  expect(JSON.stringify(screen)).not.toContain("Omar");
});

test("seule la régie change de slide, juge et retire quelqu'un", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  await expect(setSlide(code, "faux", 1)).rejects.toMatchObject({ status: 403 });
  await expect(judge(code, null, "0:0", true)).rejects.toMatchObject({ status: 403 });
  await expect(reconsider(code, null, "0:0")).rejects.toMatchObject({ status: 403 });
  await expect(kick(code, null, alice.id)).rejects.toMatchObject({ status: 403 });
  await expect(setSlide(code, hostKey, 999)).rejects.toMatchObject({ status: 400 });
  expect((await kick(code, hostKey, alice.id)).players).toEqual([]);
  expect((await getView(code, alice.token)).me).toBeNull();
  // Le prénom est de nouveau libre
  await expect(join(code, "Alice")).resolves.toBeTruthy();
});

test("album refusé s'il est vide ou s'il manque un nom ; durée inconnue ramenée à la normale", async () => {
  await expect(createRoom([])).rejects.toMatchObject({ status: 400 });
  await expect(createRoom(undefined)).rejects.toMatchObject({ status: 400 });
  await expect(createRoom([{ id: "p1", name: "  " }])).rejects.toMatchObject({ status: 400 });
  await expect(createRoom([{ id: "../x", name: "Fry" }])).rejects.toMatchObject({ status: 400 });
  const { code } = await createRoom(deck, 9999);
  expect((await getView(code, null)).duration).toBe(30);
});

test("un appareil à jour attend, et reçoit le buzz dès qu'il tombe", async () => {
  const { code, hostKey, guests: [alice, bob] } = await party("Alice", "Bob");
  const start = await setSlide(code, hostKey, 1);
  const waiting = getView(code, bob.token, start.rev);
  await buzz(code, alice.token, photo(start).turn);
  expect(photo(await waiting).buzz?.id).toBe(alice.id);
});

test("photo de profil : servie à part, effacée avec la personne", async () => {
  const { code, hostKey } = await party();
  const { view } = await join(code, "Alice", "data:image/jpeg;base64,/9j/4AAQSkZJRg==");
  expect(view.me).toMatchObject({ photo: `/cest-qui/api/salles/${code}/joueurs/${view.me!.id}/photo` });
  expect(await photoOf(code, view.me!.id)).toBe("/9j/4AAQSkZJRg==");
  await kick(code, hostKey, view.me!.id);
  expect(await photoOf(code, view.me!.id)).toBeNull();
});
