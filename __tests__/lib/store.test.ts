/** @jest-environment node */
import { MemoryStore, RedisStore, type Store } from "@/app/lib/store";

/** Faux serveur Upstash : reçoit la commande en JSON, répond { result } comme le vrai */
function fakeUpstash() {
  const db = new Map<string, Map<string, string>>();
  const run = ([command, key, ...args]: string[]) => {
    const hash = db.get(key) ?? new Map<string, string>();
    if (command !== "EXPIRE") db.set(key, hash);
    switch (command) {
      case "HGETALL": return [...hash].flat();
      case "HSET": for (let i = 0; i < args.length; i += 2) hash.set(args[i], args[i + 1]); return args.length / 2;
      case "HSETNX": if (hash.has(args[0])) return 0; hash.set(args[0], args[1]); return 1;
      case "HDEL": return args.filter((f) => hash.delete(f)).length;
      default: return 1;
    }
  };
  return jest.fn(async (_url: string, init: RequestInit) => Response.json({ result: run(JSON.parse(init.body as string)) }));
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
    await store.write("AAAA", { a: "1", b: "2" });
    expect(await store.claim("AAAA", "a", "9")).toBe(false);
    expect(await store.claim("AAAA", "c", "3")).toBe(true);
    await store.remove("AAAA", ["b"]);
    expect(await store.read("AAAA")).toEqual({ a: "1", c: "3" });
  });
});

test("mémoire : la soirée s'efface une fois expirée", async () => {
  const store = new MemoryStore();
  await store.write("AAAA", { a: "1" });
  await store.expire("AAAA", -1);
  expect(await store.read("AAAA")).toBeNull();
});

test("Redis : une erreur de la base n'est pas avalée", async () => {
  global.fetch = jest.fn(async () => Response.json({ error: "WRONGPASS" }, { status: 401 })) as unknown as typeof fetch;
  await expect(new RedisStore("https://redis.test", "faux").read("AAAA")).rejects.toThrow("WRONGPASS");
});
