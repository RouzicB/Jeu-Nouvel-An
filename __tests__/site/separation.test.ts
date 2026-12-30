/** @jest-environment node */
import * as cestQui from "@/app/cest-qui/lib/store";
import * as veilleCestQui from "@/app/cest-qui/lib/watch";
import * as quiEstLe from "@/app/lib/store";
import * as veilleQuiEstLe from "@/app/lib/watch";

// Les deux jeux partagent un serveur : par malchance, une partie de chaque peut porter le même code
const CODE = "BCDF";

test("un même code dans les deux jeux désigne deux parties différentes", async () => {
  await quiEstLe.getStore().claim(CODE, "host", "soirée");
  expect(await cestQui.getStore().read(CODE)).toBeNull();
  expect(await cestQui.getStore().claim(CODE, "host", "partie")).toBe(true);
  expect((await quiEstLe.getStore().read(CODE))?.host).toBe("soirée");
});

test("une modification dans un jeu ne réveille pas les appareils de l'autre", async () => {
  const before = { rev: "1", at: "0" };
  const waiting = veilleCestQui.nextChange(CODE, before, () => true, 150);
  veilleQuiEstLe.announce(CODE, { rev: "2", at: "0", slide: "9" });
  expect(await waiting).toBeNull();
});

test("dans une base Redis commune, chaque jeu a ses propres clés", async () => {
  const keys: string[] = [];
  global.fetch = jest.fn(async (_url: string, init: RequestInit) => {
    keys.push(String(init.body));
    return { ok: true, status: 200, json: async () => ({ result: null }) };
  }) as unknown as typeof fetch;
  await new quiEstLe.RedisStore("https://base", "jeton").photo(CODE, "a");
  await new cestQui.RedisStore("https://base", "jeton").photo(CODE, "a");
  expect(keys[0]).not.toBe(keys[1]);
});
