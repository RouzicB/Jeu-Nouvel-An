"use client";

import { useState } from "react";
import { call } from "../../lib/client";
import type { Player, RoomView } from "../../types";

interface Props {
  code: string;
  token: string;
  text: string;
  players: Player[];
  me: NonNullable<RoomView["me"]>;
  apply: (view: RoomView) => void;
}

/** Un bouton par personne ; retoucher un autre prénom change le vote */
export default function VotePanel({ code, token, text, players, me, apply }: Props) {
  /** Vote en cours d'envoi : affiché tout de suite, sans attendre la réponse */
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const chosen = sending ?? me.vote;

  const cast = async (target: string) => {
    if (target === chosen) return;
    setSending(target);
    setError(null);
    try {
      apply(await call<RoomView>(`/${code}/votes`, { method: "POST", body: { target }, headers: { "x-joueur": token } }));
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
      <h1 className="font-titre text-[1.75rem] leading-tight">{text}</h1>
      <p role="status" className="mt-3 text-sm">
        {error ?? (me.vote && !sending ? "C'est voté. Tu peux encore changer d'avis." : "Touche un prénom pour voter.")}
      </p>
      </div>
      <ul className="grid grid-cols-2 gap-2.5">
        {players.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              aria-pressed={p.id === chosen}
              disabled={sending !== null}
              onClick={() => cast(p.id)}
              className="min-h-16 w-full bg-white px-3 pt-3 pb-2 text-lg leading-tight wrap-anywhere shadow-[0_1px_4px_rgb(40_25_20/0.2)] transition active:scale-[0.98] aria-pressed:bg-encre aria-pressed:text-papier"
            >
              {p.name}
              {p.id === me.id && <span className="block text-sm">(toi)</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
