"use client";

import { useEffect, useState } from "react";
import { accueil } from "../../data/decor";
import { essaiCartes } from "../../data/essai";
import { fr } from "../../lib/typo";
import { usePhoto } from "../../lib/usePhoto";
import type { Clock } from "../../types";
import Pixels from "../scrap/Pixels";
import { Polaroid } from "../scrap/Scrap";

/** Secondes avant que la photo soit nette, puis pendant lesquelles le nom reste affiché */
const DURATION = 9;
const PAUSE = 2.5;

/** Le polaroid de l'accueil : le jeu en miniature, en boucle. `attente` : la légende tant que la photo n'est pas nette. */
export default function Devinette({ attente = "c’est qui ?", className = "" }: { attente?: string; className?: string }) {
  const [turn, setTurn] = useState(0);
  const carte = essaiCartes[turn % essaiCartes.length];
  return <Tour key={turn} {...carte} attente={attente} className={className} onEnd={() => setTurn((t) => t + 1)} />;
}

function Tour({ id, name, attente, className, onEnd }: { id: string; name: string; attente: string; className: string; onEnd: () => void }) {
  const image = usePhoto(id);
  const [clock, setClock] = useState<Clock>({ base: 0, since: null });
  const [found, setFound] = useState(false);

  useEffect(() => {
    if (!image) return;
    const timers = [
      setTimeout(() => setClock({ base: 0, since: Date.now() }), 0),
      setTimeout(() => setFound(true), DURATION * 1000),
      setTimeout(onEnd, (DURATION + PAUSE) * 1000),
    ];
    return () => timers.forEach(clearTimeout);
    // onEnd change à chaque rendu, mais fait toujours la même chose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image]);

  return (
    <div aria-hidden className={className}>
      <Polaroid scotch={accueil.scotch} legende={found ? fr(name) : attente}>
        <div className="size-full bg-encre/8">{image && <Pixels image={image} clock={clock} duration={DURATION} className="size-full object-cover" />}</div>
      </Polaroid>
    </div>
  );
}
