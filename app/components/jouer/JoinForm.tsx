"use client";

import { useState, type FormEvent } from "react";
import { call } from "../../lib/client";
import type { RoomView } from "../../types";
import Button from "../ui/Button";

export default function JoinForm({ code, onJoin }: { code: string; onJoin: (token: string, view: RoomView) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token, view } = await call<{ token: string; view: RoomView }>(`/${code}/joueurs`, { method: "POST", body: { name } });
      onJoin(token, view);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <label htmlFor="prenom" className="font-titre text-4xl">Ton prénom&nbsp;?</label>
      <p className="feutre text-2xl leading-snug">Celui que tout le monde connaît ici : on va voter pour toi.</p>
      <input
        id="prenom"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={20}
        autoComplete="given-name"
        autoCapitalize="words"
        enterKeyHint="go"
        aria-describedby={error ? "prenom-erreur" : undefined}
        aria-invalid={error !== null}
        className="h-16 w-full border-b-2 border-encre bg-white px-4 pt-1 text-2xl"
      />
      {error && <p id="prenom-erreur" role="alert">{error}</p>}
      <Button type="submit" className="px-2 text-base tracking-wider" disabled={busy || !name.trim()}>Entrer dans la partie</Button>
    </form>
  );
}
