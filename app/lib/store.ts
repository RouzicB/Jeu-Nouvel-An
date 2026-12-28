/**
 * Où vivent les soirées. Une soirée = une seule table de champs texte (voir lib/room.ts) :
 * chaque vote écrit son propre champ, donc deux votes simultanés ne peuvent pas s'effacer.
 *
 * - En local : la mémoire du serveur, rien à installer.
 * - Sur Vercel : une base Redis (Upstash), car les requêtes y sont réparties entre plusieurs serveurs sans mémoire commune.
 */
export interface Store {
  /** Tous les champs, ou null si la soirée n'existe pas (ou plus) */
  read(code: string): Promise<Record<string, string> | null>;
  write(code: string, fields: Record<string, string>): Promise<void>;
  /** Écrit le champ seulement s'il est libre ; false s'il était déjà pris */
  claim(code: string, field: string, value: string): Promise<boolean>;
  remove(code: string, fields: string[]): Promise<void>;
  /** Programme l'effacement de la soirée */
  expire(code: string, seconds: number): Promise<void>;
}

export class MemoryStore implements Store {
  private rooms = new Map<string, { fields: Map<string, string>; until: number }>();

  private room(code: string) {
    const room = this.rooms.get(code);
    if (room && room.until < Date.now()) {
      this.rooms.delete(code);
      return undefined;
    }
    return room;
  }

  private open(code: string) {
    let room = this.room(code);
    if (!room) this.rooms.set(code, (room = { fields: new Map(), until: Infinity }));
    return room;
  }

  async read(code: string) {
    const room = this.room(code);
    return room ? Object.fromEntries(room.fields) : null;
  }

  async write(code: string, fields: Record<string, string>) {
    const room = this.open(code);
    for (const [field, value] of Object.entries(fields)) room.fields.set(field, value);
  }

  async claim(code: string, field: string, value: string) {
    const room = this.open(code);
    if (room.fields.has(field)) return false;
    room.fields.set(field, value);
    return true;
  }

  async remove(code: string, fields: string[]) {
    const room = this.room(code);
    for (const field of fields) room?.fields.delete(field);
  }

  async expire(code: string, seconds: number) {
    this.open(code).until = Date.now() + seconds * 1000;
  }
}

/** Redis par son API HTTP (Upstash) : aucune dépendance, une commande par requête */
export class RedisStore implements Store {
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async run<T>(...command: (string | number)[]): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    const data = (await res.json()) as { result: T; error?: string };
    if (!res.ok || data.error) throw new Error(`Redis ${command[0]} : ${data.error ?? res.status}`);
    return data.result;
  }

  private key = (code: string) => `soiree:${code}`;

  async read(code: string) {
    // Réponse à plat : [champ, valeur, champ, valeur…]
    const flat = await this.run<string[]>("HGETALL", this.key(code));
    if (flat.length === 0) return null;
    const fields: Record<string, string> = {};
    for (let i = 0; i < flat.length; i += 2) fields[flat[i]] = flat[i + 1];
    return fields;
  }

  async write(code: string, fields: Record<string, string>) {
    await this.run("HSET", this.key(code), ...Object.entries(fields).flat());
  }

  async claim(code: string, field: string, value: string) {
    return (await this.run<number>("HSETNX", this.key(code), field, value)) === 1;
  }

  async remove(code: string, fields: string[]) {
    if (fields.length > 0) await this.run("HDEL", this.key(code), ...fields);
  }

  async expire(code: string, seconds: number) {
    await this.run("EXPIRE", this.key(code), seconds);
  }
}

// Sur globalThis : chaque route de l'API est un module à part, mais toutes doivent partager les mêmes soirées
const shared = globalThis as typeof globalThis & { soirees?: Store };

export function getStore(): Store {
  if (shared.soirees) return shared.soirees;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return (shared.soirees = new RedisStore(url, token));
  // Mieux vaut refuser que perdre des votes en silence au milieu de la soirée
  if (process.env.VERCEL) throw new Error("Base Redis manquante : renseigner KV_REST_API_URL et KV_REST_API_TOKEN (voir README).");
  return (shared.soirees = new MemoryStore());
}
