"use client";

import { useState, type FormEvent } from "react";
import { call } from "../../lib/client";
import type { RoomView } from "../../types";
import Button from "../../../components/ui/Button";
import AvatarPicker from "../../../components/jouer/AvatarPicker";

export default function JoinForm({ code, onJoin }: { code: string; onJoin: (token: string, view: RoomView) => void }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { token, view } = await call<{ token: string; view: RoomView }>(`/${code}/joueurs`, { method: "POST", body: { name, avatar } });
      onJoin(token, view);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      // « OK » sur le clavier le referme, sans entrer dans la partie : la photo est juste en dessous
      onKeyDown={(e) => {
        if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement) || e.target.type !== "text") return;
        e.preventDefault();
        e.target.blur();
      }}
      className="flex flex-col gap-5"
    >
      <label htmlFor="prenom" className="font-titre text-4xl">Ton prénom&nbsp;?</label>
      <p className="feutre text-2xl leading-snug">Il s&apos;affichera en grand quand tu buzzeras.</p>
      <input
        id="prenom"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={20}
        autoComplete="given-name"
        autoCapitalize="words"
        enterKeyHint="done"
        aria-describedby={error ? "prenom-erreur" : undefined}
        aria-invalid={error !== null}
        className="h-16 w-full border-b-2 border-encre bg-white px-4 pt-1 text-2xl"
      />
      <AvatarPicker name={name} value={avatar} onChange={setAvatar} />
      {error && <p id="prenom-erreur" role="alert">{error}</p>}
      <Button type="submit" className="px-2 text-base tracking-wider" disabled={busy || !name.trim()}>Entrer dans la partie</Button>
    </form>
  );
}
