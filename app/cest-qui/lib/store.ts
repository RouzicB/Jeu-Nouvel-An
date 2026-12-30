/**
 * Où vivent les parties. Une partie = une seule table de champs texte (voir lib/room.ts) :
 * chaque buzz réserve son propre champ, donc un seul peut gagner.
 *
 * - En local : la mémoire du serveur, rien à installer.
 * - Sur Vercel : une base Redis (Upstash), car les requêtes y sont réparties entre plusieurs serveurs sans mémoire commune.
 */
export type Fields = Record<string, string>;

/** Champ « rev » : le numéro de la dernière modification. Un appareil sait ainsi s'il est à jour. */
export const revisionOf = (fields: Fields) => Number(fields.rev ?? 0);

export interface Store {
  /** Tous les champs, ou null si la partie n'existe pas (ou plus) */
  read(code: string): Promise<Fields | null>;
  /** Seulement le numéro de la dernière modification */
  revision(code: string): Promise<number>;
  /** Écrit et efface des champs, passe au numéro suivant, et rend tous les champs : un seul aller-retour */
  update(code: string, set: Fields, remove?: string[]): Promise<Fields>;
  /** Écrit le champ seulement s'il est libre ; false s'il était déjà pris */
  claim(code: string, field: string, value: string): Promise<boolean>;
  /** Programme l'effacement de la partie */
  expire(code: string, seconds: number): Promise<void>;
  /** Les photos de profil sont rangées à part : dans la partie, chaque buzz les ferait relire toutes */
  photo(code: string, id: string): Promise<string | null>;
  savePhoto(code: string, id: string, photo: string, seconds: number): Promise<void>;
  forgetPhoto(code: string, id: string): Promise<void>;
}

type Rooms = Map<string, { fields: Map<string, string>; photos: Map<string, string>; until: number }>;

export class MemoryStore implements Store {
  constructor(private rooms: Rooms = new Map()) {}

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
    if (!room) this.rooms.set(code, (room = { fields: new Map(), photos: new Map(), until: Infinity }));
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

  async photo(code: string, id: string) {
    return this.room(code)?.photos.get(id) ?? null;
  }

  /** En mémoire, les photos partent avec la partie */
  async savePhoto(code: string, id: string, photo: string) {
    this.open(code).photos.set(id, photo);
  }

  async forgetPhoto(code: string, id: string) {
    this.room(code)?.photos.delete(id);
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

  private key = (code: string) => `cestqui:${code}`;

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

  private photoKey = (code: string, id: string) => `cestqui-photo:${code}:${id}`;

  async photo(code: string, id: string) {
    return this.run<string | null>("GET", this.photoKey(code, id));
  }

  async savePhoto(code: string, id: string, photo: string, seconds: number) {
    await this.run("SET", this.photoKey(code, id), photo, "EX", seconds);
  }

  async forgetPhoto(code: string, id: string) {
    await this.run("DEL", this.photoKey(code, id));
  }
}

// Sur globalThis : chaque route de l'API est un module à part, mais toutes doivent partager les mêmes parties.
// Seulement les données, pas l'objet qui les gère : sinon « npm run dev » garderait l'ancien code après une modification.
const shared = globalThis as typeof globalThis & { parties?: Rooms };
let store: Store | undefined;

export const getStore = (): Store => (store ??= open());

/** Les accès à la base Redis ; null s'ils ne sont pas réglés */
export function redisSettings(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

function open(): Store {
  const redis = redisSettings();
  if (redis) return new RedisStore(redis.url, redis.token);
  // Mieux vaut refuser que perdre des points en silence au milieu de la partie
  if (process.env.VERCEL) throw new Error("Base Redis manquante : renseigner KV_REST_API_URL et KV_REST_API_TOKEN (voir README).");
  return new MemoryStore((shared.parties ??= new Map()));
}
