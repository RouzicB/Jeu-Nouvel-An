"use client";

import { useRef, useState } from "react";
import { call } from "../../lib/client";
import type { RoomView, Screen } from "../../types";
import { Pastille } from "../scrap/Scrap";
import Avatar from "../../../components/ui/Avatar";

interface Props {
  code: string;
  token: string;
  screen: Extract<Screen, { kind: "photo" }>;
  me: NonNullable<RoomView["me"]>;
  /** Secondes à attendre avant de pouvoir rebuzzer, après une erreur */
  wait: number;
  apply: (view: RoomView) => void;
  onError: (message: string | null) => void;
}

const SIZE = "w-[min(78vw,46dvh)]";

/** Le buzzer : un gros bouton, qui se bloque dès que quelqu'un a la parole, et quelques secondes après une erreur */
export default function BuzzPanel({ code, token, screen, me, wait, apply, onError }: Props) {
  /** L'essai pour lequel ce téléphone vient de buzzer, le temps que le serveur réponde */
  const [sent, setSent] = useState<string | null>(null);
  const busy = useRef(false);
  const { buzz, turn } = screen;

  const press = async () => {
    if (busy.current) return;
    busy.current = true;
    navigator.vibrate?.(30);
    setSent(turn);
    onError(null);
    try {
      apply(await call<RoomView>(`/${code}/buzz`, { method: "POST", body: { turn }, headers: { "x-joueur": token }, tries: 3, timeout: 4000 }));
    } catch (e) {
      onError((e as Error).message);
    }
    busy.current = false;
    setSent(null);
  };

  if (buzz) {
    return (
      <Pastille fond={buzz.id === me.id ? "sauge" : "beurre"} className={SIZE}>
        <Avatar player={buzz} className="w-[52cqw]" />
      </Pastille>
    );
  }
  if (wait > 0) {
    return (
      <Pastille fond="rose" className={SIZE}>
        <span className="font-titre text-[45cqw] tabular-nums">{wait}</span>
      </Pastille>
    );
  }
  return (
    <button
      type="button"
      // Dès que le doigt touche l'écran, sans attendre qu'il se relève ; onClick sert au clavier
      onPointerDown={press}
      onClick={press}
      aria-disabled={sent === turn}
      className={`${SIZE} rounded-full transition-transform duration-75 select-none active:scale-[0.94] ${sent === turn ? "scale-[0.94]" : ""}`}
    >
      <Pastille fond="cerise">
        <span className="font-titre text-[25cqw] text-papier">Buzz&nbsp;!</span>
      </Pastille>
    </button>
  );
}
