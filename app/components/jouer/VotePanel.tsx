"use client";

import { useRef, useState } from "react";
import { call } from "../../lib/client";
import type { Player, RoomView } from "../../types";
import Avatar from "../ui/Avatar";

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
  /** Choix pas encore confirmé par le serveur : affiché tout de suite, sans attendre la réponse */
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wanted = useRef<string | null>(null);
  const chosen = pending ?? me.vote;

  const cast = async (target: string) => {
    if (target === chosen) return;
    navigator.vibrate?.(15);
    setPending(target);
    setError(null);
    // Un envoi est déjà en route : il repartira avec ce nouveau choix
    const busy = wanted.current !== null;
    wanted.current = target;
    if (busy) return;
    try {
      let sent: string;
      do {
        sent = wanted.current;
        apply(await call<RoomView>(`/${code}/votes`, { method: "POST", body: { target: sent }, headers: { "x-joueur": token }, tries: 4 }));
      } while (wanted.current !== sent);
    } catch (e) {
      setError((e as Error).message);
    }
    wanted.current = null;
    setPending(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
      <h1 className="font-titre text-[1.75rem] leading-tight">{text}</h1>
      <p role="status" className="mt-3 text-sm">
        {error ?? (chosen ? "C'est voté. Tu peux encore changer d'avis." : "Touche un prénom pour voter.")}
      </p>
      </div>
      <ul className="grid grid-cols-2 gap-2.5">
        {players.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              aria-pressed={p.id === chosen}
              onClick={() => cast(p.id)}
              className="flex min-h-16 w-full items-center gap-2 bg-white px-1.5 py-2 text-left leading-tight shadow-[0_1px_4px_rgb(40_25_20/0.2)] transition-transform active:scale-[0.98] aria-pressed:bg-encre aria-pressed:text-papier"
            >
              <Avatar player={p} className="w-9" />
              <span className="min-w-0 pt-1 text-[0.95rem] wrap-anywhere">
                {p.name}
                {p.id === me.id && <span className="block text-sm">(toi)</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
