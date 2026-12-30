/** Appel à l'API du jeu depuis le navigateur ; en cas de refus, l'erreur porte le message à afficher */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

interface Options {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Au-delà, la requête est considérée comme perdue (en ms) */
  timeout?: number;
  /** Nombre d'essais si le réseau ou le serveur flanche : seulement pour une action qu'on peut refaire sans dégât */
  tries?: number;
}

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function send<T>(path: string, { method = "GET", body, headers, signal, timeout = 8000 }: Options): Promise<T> {
  const control = new AbortController();
  const stop = () => control.abort();
  const timer = setTimeout(stop, timeout);
  signal?.addEventListener("abort", stop);
  let res: Response;
  let data;
  try {
    res = await fetch(`/cest-qui/api/salles${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: control.signal,
    });
    data = await res.json();
  } catch {
    throw new ApiError(0, "Pas de réseau. Vérifie ta connexion.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? "Le serveur a un petit souci. Réessaie.");
  return data as T;
}

export async function call<T>(path: string, options: Options = {}): Promise<T> {
  for (let left = (options.tries ?? 1) - 1; ; left--) {
    try {
      return await send<T>(path, options);
    } catch (error) {
      const lost = error instanceof ApiError && (error.status === 0 || error.status >= 500);
      if (!lost || left <= 0) throw error;
      await pause(400);
    }
  }
}
