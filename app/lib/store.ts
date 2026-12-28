/**
 * Où vivent les soirées. Une soirée = une seule table de champs texte (voir lib/room.ts) :
 * chaque vote écrit son propre champ, donc deux votes simultanés ne peuvent pas s'effacer.
 *
 * - En local : la mémoire du serveur, rien à installer.
 * - Sur Vercel : une base Redis (Upstash), car les requêtes y sont réparties entre plusieurs serveurs sans mémoire commune.
 */
export type Fields = Record<string, string>;

/** Champ « rev » : le numéro de la dernière modification. Un appareil sait ainsi s'il est à jour. */
export const revisionOf = (fields: Fields) => Number(fields.rev ?? 0);

export interface Store {
  /** Tous les champs, ou null si la soirée n'existe pas (ou plus) */
  read(code: string): Promise<Fields | null>;
  /** Seulement le numéro de la dernière modification */
  revision(code: string): Promise<number>;
  /** Écrit et efface des champs, passe au numéro suivant, et rend tous les champs : un seul aller-retour */
  update(code: string, set: Fields, remove?: string[]): Promise<Fields>;
  /** Écrit le champ seulement s'il est libre ; false s'il était déjà pris */
  claim(code: string, field: string, value: string): Promise<boolean>;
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

  async revision(code: string) {
    return Number(this.room(code)?.fields.get("rev") ?? 0);
  }

  async update(code: string, set: Fields, remove: string[] = []) {
    const { fields } = this.open(code);
    for (const field of remove) fields.delete(field);
    for (const [field, value] of Object.entries(set)) fields.set(field, value);
    fields.set("rev", String(Number(fields.get("rev") ?? 0) + 1));
    return Object.fromEntries(fields);
  }

  async claim(code: string, field: string, value: string) {
    const room = this.open(code);
    if (room.fields.has(field)) return false;
    room.fields.set(field, value);
    return true;
  }

  async expire(code: string, seconds: number) {
    this.open(code).until = Date.now() + seconds * 1000;
  }
}

type Command = (string | number)[];

/** Réponse à plat d'HGETALL : [champ, valeur, champ, valeur…] */
function toFields(flat: string[]): Fields {
  const fields: Fields = {};
  for (let i = 0; i < flat.length; i += 2) fields[flat[i]] = flat[i + 1];
  return fields;
}

/** Redis par son API HTTP (Upstash) : aucune dépendance */
export class RedisStore implements Store {
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(this.url.replace(/\/$/, "") + path, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(`Redis : ${data.error ?? res.status}`);
    return data as T;
  }

  private async run<T>(...command: Command): Promise<T> {
    return (await this.post<{ result: T }>("", command)).result;
  }

  /** Plusieurs commandes d'un bloc : rien ne peut s'intercaler. Rend la réponse de la dernière. */
  private async together<T>(...commands: Command[]): Promise<T> {
    const answers = await this.post<{ result: T; error?: string }[]>("/multi-exec", commands);
    const failed = answers.find((a) => a.error);
    if (failed) throw new Error(`Redis : ${failed.error}`);
    return answers[answers.length - 1].result;
  }

  private key = (code: string) => `soiree:${code}`;

  async read(code: string) {
    const flat = await this.run<string[]>("HGETALL", this.key(code));
    return flat.length > 0 ? toFields(flat) : null;
  }

  async revision(code: string) {
    return Number((await this.run<string | null>("HGET", this.key(code), "rev")) ?? 0);
  }

  async update(code: string, set: Fields, remove: string[] = []) {
    const key = this.key(code);
    return toFields(
      await this.together<string[]>(
        ...(remove.length > 0 ? [["HDEL", key, ...remove]] : []),
        ["HSET", key, ...Object.entries(set).flat()],
        ["HINCRBY", key, "rev", 1],
        ["HGETALL", key],
      ),
    );
  }

  async claim(code: string, field: string, value: string) {
    return (await this.run<number>("HSETNX", this.key(code), field, value)) === 1;
  }

  async expire(code: string, seconds: number) {
    await this.run("EXPIRE", this.key(code), seconds);
  }
}

// Sur globalThis : chaque route de l'API est un module à part, mais toutes doivent partager les mêmes soirées
const shared = globalThis as typeof globalThis & { base?: Store };

export function getStore(): Store {
  if (shared.base) return shared.base;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return (shared.base = new RedisStore(url, token));
  // Mieux vaut refuser que perdre des votes en silence au milieu de la soirée
  if (process.env.VERCEL) throw new Error("Base Redis manquante : renseigner KV_REST_API_URL et KV_REST_API_TOKEN (voir README).");
  return (shared.base = new MemoryStore());
}
