/** @jest-environment node */
import { questions } from "@/app/data/questions";
import { slideCount } from "@/app/lib/deck";
import { createRoom, getView, join, kick, photoOf, setSlide, vote } from "@/app/lib/room";
import { getStore } from "@/app/lib/store";
import { nextChange } from "@/app/lib/watch";

async function party(...names: string[]) {
  const { code, hostKey } = await createRoom();
  const guests = [];
  for (const name of names) {
    const { token, view } = await join(code, name);
    guests.push({ token, id: view.me!.id });
  }
  return { code, hostKey, guests };
}

test("une manche complète : vote secret, résultat, palmarès", async () => {
  const { code, hostKey, guests: [alice, bob, chloe] } = await party("Alice", "Bob", "Chloé");
  await setSlide(code, hostKey, 1);
  await vote(code, alice.token, bob.id);
  const during = await vote(code, chloe.token, bob.id);
  expect(during.me?.vote).toBe(bob.id);
  expect(during.screen).toEqual(expect.objectContaining({ kind: "question", voted: 2 }));
  // Pendant le vote, rien ne trahit la tendance
  expect(during.screen).not.toHaveProperty("ranking");

  const { screen } = await setSlide(code, hostKey, 2);
  expect(screen).toEqual(expect.objectContaining({ kind: "result", votes: 2, winners: [{ id: bob.id, name: "Bob" }] }));

  const final = await setSlide(code, hostKey, slideCount(questions.length) - 1);
  expect(final.screen).toEqual({ kind: "final", prizes: [{ prize: questions[0].prize, names: "Bob" }], champions: { ids: [bob.id], names: "Bob", count: 1 } });
});

test("palmarès : à égalité de prix, la palme va à tous les ex æquo", async () => {
  const { code, hostKey, guests: [alice, bob, chloe] } = await party("Alice", "Bob", "Chloé");
  await setSlide(code, hostKey, 1);
  await vote(code, chloe.token, alice.id);
  await setSlide(code, hostKey, 3);
  await vote(code, chloe.token, bob.id);
  const { screen } = await setSlide(code, hostKey, slideCount(questions.length) - 1);
  expect(screen).toMatchObject({ kind: "final", champions: { ids: [alice.id, bob.id], names: "Alice et Bob", count: 1 } });
});

test("votes simultanés : aucun ne se perd, et changer d'avis ne compte qu'une fois", async () => {
  const { code, hostKey, guests } = await party(...Array.from({ length: 20 }, (_, i) => `Invité ${i}`));
  await setSlide(code, hostKey, 1);
  await Promise.all(guests.map((g) => vote(code, g.token, guests[0].id)));
  await vote(code, guests[3].token, guests[1].id);
  const { screen } = await setSlide(code, hostKey, 2);
  expect(screen.kind === "result" && screen.ranking.map((s) => s.votes)).toEqual([19, 1]);
});

test("vote refusé hors d'une question, sans jeton, ou pour une personne absente", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  await expect(vote(code, alice.token, alice.id)).rejects.toMatchObject({ status: 409 });
  await setSlide(code, hostKey, 1);
  await expect(vote(code, null, alice.id)).rejects.toMatchObject({ status: 401 });
  await expect(vote(code, `${alice.id}.faux`, alice.id)).rejects.toMatchObject({ status: 401 });
  await expect(vote(code, alice.token, "inconnu")).rejects.toMatchObject({ status: 400 });
});

test("les secrets ne sortent jamais", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  const seen = JSON.stringify(await getView(code, null));
  expect(seen).not.toContain(hostKey);
  expect(seen).not.toContain(alice.token.split(".")[1]);
});

test("seule la régie change de slide et retire quelqu'un", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  await expect(setSlide(code, "faux", 1)).rejects.toMatchObject({ status: 403 });
  await expect(kick(code, null, alice.id)).rejects.toMatchObject({ status: 403 });
  await expect(setSlide(code, hostKey, 999)).rejects.toMatchObject({ status: 400 });
  expect((await kick(code, hostKey, alice.id)).players).toEqual([]);
  expect((await getView(code, alice.token)).me).toBeNull();
  // Le prénom est de nouveau libre
  await expect(join(code, "Alice")).resolves.toBeTruthy();
});

test("prénoms : doublons, vides et trop longs refusés", async () => {
  const { code } = await party("Alice");
  await expect(join(code, "  ALICE ")).rejects.toMatchObject({ status: 409 });
  await expect(join(code, "   ")).rejects.toMatchObject({ status: 400 });
  await expect(join(code, { nom: "x" })).rejects.toMatchObject({ status: 400 });
  await expect(join(code, "x".repeat(21))).rejects.toMatchObject({ status: 400 });
});

const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

test("photo ou émoji : visibles de tous, jusque dans le résultat, et la photo voyage à part", async () => {
  const { code, hostKey, guests: [alice] } = await party("Alice");
  const bob = (await join(code, "Bob", "🦆")).view.me!;
  const chloe = (await join(code, "Chloé", JPEG)).view.me!;
  const photo = `/api/salles/${code}/joueurs/${chloe.id}/photo`;
  const { players } = await getView(code, null);
  expect(players).toEqual([{ id: alice.id, name: "Alice" }, { id: bob.id, name: "Bob", emoji: "🦆" }, { id: chloe.id, name: "Chloé", photo }]);
  expect(await photoOf(code, chloe.id)).toBe("/9j/4AAQSkZJRg==");
  expect(JSON.stringify(await getStore().read(code))).not.toContain("/9j/");

  await setSlide(code, hostKey, 1);
  await vote(code, alice.token, chloe.id);
  expect((await setSlide(code, hostKey, 2)).screen).toMatchObject({ winners: [{ name: "Chloé", photo }] });

  // Une personne retirée emporte sa photo
  await kick(code, hostKey, chloe.id);
  expect(await photoOf(code, chloe.id)).toBeNull();
});

test("photo refusée : le prénom reste libre", async () => {
  const { code } = await party();
  for (const bad of ["abc", "<svg>", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/jpeg;base64,PHN2Zz4=", JPEG + "A".repeat(200_000), { a: 1 }]) {
    await expect(join(code, "Alice", bad)).rejects.toMatchObject({ status: 400 });
  }
  await expect(join(code, "Alice", null)).resolves.toBeTruthy();
});

test("soirée inconnue", async () => {
  await expect(getView("ZZZZZ", null)).rejects.toMatchObject({ status: 404 });
});

/** Vrai si la promesse est encore en attente après `ms` */
const stillWaiting = (promise: Promise<unknown>, ms: number) =>
  Promise.race([promise.then(() => false), new Promise<boolean>((resolve) => setTimeout(() => resolve(true), ms))]);

describe("en direct", () => {
  test("un appareil à jour attend, puis reçoit le changement aussitôt", async () => {
    const { code, hostKey, guests: [alice] } = await party("Alice");
    const { rev } = await getView(code, alice.token);
    const waiting = getView(code, alice.token, rev);
    expect(await stillWaiting(waiting, 50)).toBe(true);
    const started = Date.now();
    await setSlide(code, hostKey, 1);
    expect((await waiting).slide).toBe(1);
    expect(Date.now() - started).toBeLessThan(100);
  });

  test("un appareil en retard est servi sans attendre", async () => {
    const { code, hostKey, guests: [alice] } = await party("Alice");
    const { rev } = await getView(code, alice.token);
    await setSlide(code, hostKey, 1);
    expect((await getView(code, alice.token, rev)).slide).toBe(1);
  });

  test("un vote réveille la télé, pas les autres téléphones", async () => {
    const { code, hostKey, guests: [alice, bob] } = await party("Alice", "Bob");
    const { rev } = await setSlide(code, hostKey, 1);
    const leave = new AbortController();
    const tv = getView(code, null, rev);
    const phone = getView(code, bob.token, rev, leave.signal);
    await vote(code, alice.token, bob.id);
    expect((await tv).screen).toMatchObject({ voted: 1 });
    expect(await stillWaiting(phone, 400)).toBe(true);
    leave.abort();
    await phone;
  });

  test("changement fait par un autre serveur : la ronde le trouve", async () => {
    const { code, guests: [alice] } = await party("Alice");
    const { rev } = await getView(code, alice.token);
    const waiting = getView(code, alice.token, rev);
    // Écrit directement dans la base, sans prévenir ce serveur
    await getStore().update(code, { slide: "1" });
    expect((await waiting).slide).toBe(1);
  });

  test("rien ne bouge : l'attente se termine d'elle-même", async () => {
    const { code } = await party("Alice");
    const fields = (await getStore().read(code))!;
    expect(await nextChange(code, fields, () => true, 30)).toBeNull();
  });
});
