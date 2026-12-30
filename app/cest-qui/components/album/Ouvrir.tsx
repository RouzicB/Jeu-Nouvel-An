"use client";

import { useState, type FormEvent } from "react";
import { unlock } from "../../lib/en-ligne";
import Button from "../../../components/ui/Button";

/** L'album en ligne est fermé : les réponses sont dedans, et les invités connaissent l'adresse du site */
export default function Ouvrir() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await unlock(password);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mt-10 flex max-w-md flex-col items-start gap-4">
      <label htmlFor="mot-de-passe" className="feutre text-2xl">Le mot de passe de l&apos;album&nbsp;?</label>
      <input
        id="mot-de-passe"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        aria-describedby={error ? "mot-de-passe-erreur" : undefined}
        aria-invalid={error !== null}
        className="h-14 w-full border-b-2 border-encre bg-white px-4 text-xl"
      />
      {error && <p id="mot-de-passe-erreur" role="alert">{error}</p>}
      <Button type="submit" disabled={busy || !password.trim()}>Ouvrir l&apos;album</Button>
    </form>
  );
}
