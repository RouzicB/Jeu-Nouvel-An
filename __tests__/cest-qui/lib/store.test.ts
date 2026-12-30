/** @jest-environment node */
import { getStore, MemoryStore, RedisStore, type Store } from "@/app/cest-qui/lib/store";

/** Faux serveur Upstash : reçoit une commande, ou plusieurs sur /multi-exec, et répond { result } comme le vrai */
function fakeUpstash() {
  const db = new Map<string, Map<string, string>>();
  const run = ([command, key, ...args]: string[]) => {
    const hash = db.get(key) ?? new Map<string, string>();
    if (command !== "EXPIRE") db.set(key, hash);
    switch (command) {
      case "SET": hash.set("", args[0]); return "OK";
      case "GET": return hash.get("") ?? null;
      case "DEL": return Number(db.delete(key));
      case "HGETALL": return [...hash].flat();
      case "HGET": return hash.get(args[0]) ?? null;
      case "HINCRBY": hash.set(args[0], String(Number(hash.get(args[0]) ?? 0) + Number(args[1]))); return Number(hash.get(args[0]));
      case "HSET": for (let i = 0; i < args.length; i += 2) hash.set(args[i], args[i + 1]); return args.length / 2;
      case "HSETNX": if (hash.has(args[0])) return 0; hash.set(args[0], args[1]); return 1;
      case "HDEL": return args.filter((f) => hash.delete(f)).length;
      default: return 1;
    }
  };
  return jest.fn(async (url: string, init: RequestInit) => {
    const sent = JSON.parse(init.body as string);
    return Response.json(url.endsWith("/multi-exec") ? sent.map((command: string[]) => ({ result: run(command) })) : { result: run(sent) });
  });
}

const stores: [string, () => Store][] = [
  ["mémoire", () => new MemoryStore()],
  ["Redis", () => new RedisStore("https://redis.test", "jeton")],
];

describe.each(stores)("stockage : %s", (_name, create) => {
  beforeEach(() => {
    global.fetch = fakeUpstash() as unknown as typeof fetch;
  });

  test("lire, écrire, réserver, effacer", async () => {
    const store = create();
    expect(await store.read("AAAA")).toBeNull();
    expect(await store.revision("AAAA")).toBe(0);
    expect(await store.update("AAAA", { a: "1", b: "2" })).toEqual({ a: "1", b: "2", rev: "1" });
    expect(await store.claim("AAAA", "a", "9")).toBe(false);
    expect(await store.claim("AAAA", "c", "3")).toBe(true);
    expect(await store.update("AAAA", { d: "4" }, ["b"])).toEqual({ a: "1", c: "3", d: "4", rev: "2" });
    expect(await store.revision("AAAA")).toBe(2);
    expect(await store.read("AAAA")).toEqual({ a: "1", c: "3", d: "4", rev: "2" });
  });

  test("photos : rangées à part de la partie, et effacées sur demande", async () => {
    const store = create();
    await store.update("AAAA", { a: "1" });
    expect(await store.photo("AAAA", "x")).toBeNull();
    await store.savePhoto("AAAA", "x", "/9j/abcd", 60);
    expect(await store.photo("AAAA", "x")).toBe("/9j/abcd");
    expect(await store.photo("AAAA", "y")).toBeNull();
    expect(await store.read("AAAA")).toEqual({ a: "1", rev: "1" });
    await store.forgetPhoto("AAAA", "x");
    expect(await store.photo("AAAA", "x")).toBeNull();
  });
});

test("code rechargé en cours de partie (npm run dev) : les parties restent, gérées par le nouveau code", async () => {
  await getStore().update("AAAA", { a: "1" });
  let reloaded!: Store;
  jest.isolateModules(() => {
    reloaded = (jest.requireActual("@/app/cest-qui/lib/store") as { getStore: typeof getStore }).getStore();
  });
  expect(reloaded).not.toBe(getStore());
  expect(await reloaded.read("AAAA")).toEqual({ a: "1", rev: "1" });
  await reloaded.savePhoto("AAAA", "x", "/9j/abcd", 60);
  expect(await getStore().photo("AAAA", "x")).toBe("/9j/abcd");
});

test("mémoire : la partie s'efface une fois expirée", async () => {
  const store = new MemoryStore();
  await store.update("AAAA", { a: "1" });
  await store.expire("AAAA", -1);
  expect(await store.read("AAAA")).toBeNull();
});

test("Redis : une erreur de la base n'est pas avalée", async () => {
  global.fetch = jest.fn(async () => Response.json({ error: "WRONGPASS" }, { status: 401 })) as unknown as typeof fetch;
  await expect(new RedisStore("https://redis.test", "faux").read("AAAA")).rejects.toThrow("WRONGPASS");

  global.fetch = jest.fn(async () => Response.json([{ result: 1 }, { error: "OOM" }])) as unknown as typeof fetch;
  await expect(new RedisStore("https://redis.test", "jeton").update("AAAA", { a: "1" })).rejects.toThrow("OOM");
});
