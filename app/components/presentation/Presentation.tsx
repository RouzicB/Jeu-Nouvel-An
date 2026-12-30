"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import type { RoomView, ScrapName } from "../../types";
import { collageOf, collages } from "../../data/collages";
import sizes from "../../data/scrap-sizes.json";
import { call } from "../../lib/client";
import { collageIdOf } from "../../lib/deck";
import { preload } from "../../lib/preload";
import { useRoom } from "../../lib/useRoom";
import { hostStorage, useStored } from "../../lib/useStored";
import FinalSlide from "../slides/FinalSlide";
import LobbySlide from "../slides/LobbySlide";
import QuestionSlide from "../slides/QuestionSlide";
import ResultSlide from "../slides/ResultSlide";
import { fondStyle } from "../scrap/Scrap";
import { buttonClass } from "../ui/Button";
import Controls from "./Controls";

interface Props {
  code: string;
  /** Adresse à taper à la main, à côté du QR code */
  address: string;
  qr: ReactNode;
  /** L'état de la soirée arrivé avec la page ; null si elle n'existe pas */
  initial: RoomView | null;
}

const FORWARD = ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"];
const BACK = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"];

/**
 * L'écran du salon. Flèches, espace ou télécommande de présentation pour avancer, F pour le plein écran.
 * Seul le navigateur qui a créé la soirée a la clé ; ouvert ailleurs, le même lien donne un écran qui suit sans commander.
 */
export default function Presentation({ code, address, qr, initial }: Readonly<Props>) {
  const hostKey = useStored(hostStorage(code));
  const { view, problem, apply } = useRoom(code, null, initial);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const slide = view?.slide;
  const slideCount = view?.slideCount;

  const act = useCallback(
    async (path: string, method: string, body: unknown) => {
      if (!hostKey || busy.current) return;
      busy.current = true;
      try {
        apply(await call<RoomView>(path, { method, body, headers: { "x-regie": hostKey }, tries: 3 }));
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        busy.current = false;
      }
    },
    [hostKey, apply],
  );

  const move = useCallback(
    (step: 1 | -1) => {
      if (slide === undefined || slideCount === undefined) return;
      const next = slide + step;
      if (next >= 0 && next < slideCount) void act(`/${code}`, "PATCH", { slide: next });
    },
    [act, code, slide, slideCount],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      // Espace ou Entrée sur un bouton : c'est le bouton qui répond
      if ((e.key === " " || e.key === "Enter") && (e.target as HTMLElement).closest("button, a")) return;
      if (FORWARD.includes(e.key)) move(1);
      else if (BACK.includes(e.key)) move(-1);
      else if (e.key.toLowerCase() === "f") toggleFullscreen();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  // Tous les collages sont chargés pendant que les invités s'inscrivent : aucune image n'apparaît en retard
  useEffect(() => {
    const id = window.setTimeout(() => preload(Object.keys(sizes) as ScrapName[]), 1500);
    return () => window.clearTimeout(id);
  }, []);

  if (problem === "missing") {
    return (
      <main style={fondStyle(collages.accueil.fond)} className="flex h-dvh flex-col text-papier items-center justify-center gap-6 p-6 text-center">
        <h1 className="font-titre text-grand">Cette soirée n&apos;existe pas, ou elle est terminée.</h1>
        <Link href="/qui-est-le" className={buttonClass}>En lancer une nouvelle</Link>
      </main>
    );
  }
  if (!view) return <main style={fondStyle(collages.accueil.fond)} className="h-dvh" aria-busy />;

  const { screen, players } = view;
  const collage = collageOf(collageIdOf(screen));
  return (
    <main className="relative h-dvh overflow-hidden">
      {/* La nouvelle page se fond par-dessus l'ancienne, sans passer par le noir */}
      <AnimatePresence initial={false}>
        <m.section
          key={view.slide}
          className="scene absolute inset-0 isolate"
          style={fondStyle(collage.fond)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          {screen.kind === "lobby" && (
            <LobbySlide code={code} address={address} qr={qr} players={players} onKick={hostKey ? (id) => act(`/${code}/joueurs`, "DELETE", { id }) : undefined} />
          )}
          {screen.kind === "question" && <QuestionSlide screen={screen} code={code} qr={qr} playerCount={players.length} />}
          {screen.kind === "result" && <ResultSlide screen={screen} />}
          {screen.kind === "final" && <FinalSlide screen={screen} />}
        </m.section>
      </AnimatePresence>
      {(error || problem === "offline") && (
        <p role="alert" className="etiquette absolute top-3 left-1/2 z-10 -translate-x-1/2">
          {error ?? "Connexion perdue, on réessaie…"}
        </p>
      )}
      {hostKey && <Controls view={view} onMove={move} onFullscreen={toggleFullscreen} />}
    </main>
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}
