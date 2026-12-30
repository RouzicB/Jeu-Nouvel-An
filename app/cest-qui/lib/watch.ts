import { getStore, revisionOf, type Fields } from "./store";

/**
 * Prévient les appareils dès qu'une partie change. Chacun laisse une requête ouverte ; elle reçoit sa réponse à la modification suivante.
 *
 * - Modification faite sur ce serveur : les appareils sont prévenus aussitôt (announce).
 * - Faite sur un autre serveur Vercel : une seule ronde par partie relit le numéro de modification dans la base, pour tout le monde.
 */
interface Watch {
  /** Numéro de la dernière modification vue ici */
  seen: number;
  /** Quand elle a eu lieu */
  at: number;
  last?: Fields;
  waiting: Set<(fields: Fields) => void>;
}

/** Entre deux rondes. Une partie calme est relue moins souvent : l'offre gratuite d'Upstash compte chaque lecture. */
const EVERY = 250;
const EVERY_WHEN_CALM = 1000;
const CALM_AFTER = 60_000;

// Sur globalThis, comme la base : les routes qui écrivent réveillent la route qui attend. Un nom à part : « Qui est le… ? » a ses propres veilles.
const shared = globalThis as typeof globalThis & { veillesParties?: Map<string, Watch> };
const watches = (shared.veillesParties ??= new Map());

export function announce(code: string, fields: Fields) {
  const watch = watches.get(code);
  if (!watch || revisionOf(fields) <= watch.seen) return;
  watch.seen = revisionOf(fields);
  watch.at = Date.now();
  watch.last = fields;
  for (const wake of [...watch.waiting]) wake(fields);
}

async function patrol(code: string, watch: Watch) {
  while (watch.waiting.size > 0) {
    await new Promise((resolve) => setTimeout(resolve, Date.now() - watch.at > CALM_AFTER ? EVERY_WHEN_CALM : EVERY));
    if (watch.waiting.size === 0) break;
    try {
      if ((await getStore().revision(code)) === watch.seen) continue;
      const fields = await getStore().read(code);
      if (fields) announce(code, fields);
    } catch {
      // La base a eu un raté : la ronde suivante rattrapera
    }
  }
  watches.delete(code);
}

/** Attend une modification qui compte pour cet appareil, au plus `hold` ms ; null si rien n'a bougé */
export function nextChange(code: string, from: Fields, matters: (fields: Fields) => boolean, hold: number, signal?: AbortSignal): Promise<Fields | null> {
  return new Promise((resolve) => {
    const known = watches.get(code);
    const watch: Watch = known ?? { seen: revisionOf(from), at: Number(from.at), waiting: new Set() };
    const finish = (fields: Fields | null) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", giveUp);
      watch.waiting.delete(wake);
      resolve(fields);
    };
    const giveUp = () => finish(null);
    const wake = (fields: Fields) => {
      if (revisionOf(fields) > revisionOf(from) && matters(fields)) finish(fields);
    };
    const timer = setTimeout(giveUp, hold);
    signal?.addEventListener("abort", giveUp);
    watch.waiting.add(wake);
    if (!known) {
      watches.set(code, watch);
      void patrol(code, watch);
    }
    if (signal?.aborted) giveUp();
    // La partie a pu changer entre la lecture et l'inscription ici
    else if (watch.last) wake(watch.last);
  });
}
