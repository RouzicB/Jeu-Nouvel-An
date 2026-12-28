/** Appel à l'API du jeu depuis le navigateur ; en cas de refus, l'erreur porte le message à afficher */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function call<T>(path: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/salles${path}`, {
      method: init.method ?? "GET",
      headers: { "Content-Type": "application/json", ...init.headers },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Pas de réseau. Vérifie ta connexion.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? "Le serveur a un petit souci. Réessaie.");
  return data as T;
}
