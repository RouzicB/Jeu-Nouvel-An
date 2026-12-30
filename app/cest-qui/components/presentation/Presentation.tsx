"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { accueil, decorOf } from "../../data/decor";
import sizes from "../../../data/scrap-sizes.json";
import { call } from "../../lib/client";
import { play } from "../../lib/sounds";
import { usePrepare } from "../../lib/usePrepare";
import { useRoom } from "../../lib/useRoom";
import { hostStorage, useStored } from "../../lib/useStored";
import { useWakeLock } from "../../lib/useWakeLock";
import type { RoomView, ScrapName, Screen } from "../../types";
import { fondStyle, scrapUrl } from "../scrap/Scrap";
import FinalSlide from "../slides/FinalSlide";
import LobbySlide from "../slides/LobbySlide";
import PhotoSlide from "../slides/PhotoSlide";
import { buttonClass } from "../../../components/ui/Button";
import Controls from "./Controls";

interface Props {
  code: string;
  qr: ReactNode;
  /** L'état de la partie arrivé avec la page ; null si elle n'existe pas */
  initial: RoomView | null;
}

const FORWARD = ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"];
const BACK = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace"];
/** Juste après un buzz, les touches ne répondent pas (en ms) : le « suite » qu'on s'apprêtait à faire ne devient pas un « juste » */
const HANDS_OFF = 700;

/**
 * L'écran du salon. Flèches, espace ou télécommande de présentation pour avancer et pour juger les réponses, F pour le plein écran.
 * Seul le navigateur qui a créé la partie a la clé ; ouvert ailleurs, le même lien donne un écran qui suit sans commander.
 */
export default function Presentation({ code, qr, initial }: Readonly<Props>) {
  const hostKey = useStored(hostStorage(code));
  const { view, skew, problem, apply } = useRoom(code, null, initial);
  const loading = usePrepare(code);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const buzzedAt = useRef(0);
  useWakeLock();

  const screen = view?.screen;
  const slide = view?.slide;
  const turn = screen?.kind === "photo" ? screen.turn : null;
  const buzzing = screen?.kind === "photo" && screen.buzz !== null;
  const misses = screen?.kind === "photo" ? screen.misses : 0;
  const last = view ? view.slideCount - 1 : 0;

  const act = useCallback(
    async (path: string, method: string, body: unknown) => {
      if (!hostKey || busy.current) return;
      busy.current = true;
      try {
        apply(await call<RoomView>(`/${code}${path}`, { method, body, headers: { "x-regie": hostKey }, tries: 3 }));
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        busy.current = false;
      }
    },
    [hostKey, code, apply],
  );

  /** Avancer, reculer… ou, quand quelqu'un a la parole, dire « juste » ou « faux » */
  const move = useCallback(
    (step: 1 | -1) => {
      if (slide === undefined || Date.now() - buzzedAt.current < HANDS_OFF) return;
      if (buzzing) return void act("/verdict", "POST", { turn, right: step === 1 });
      if (step === -1 && misses > 0) return void act("/verdict", "DELETE", { turn });
      const next = slide + step;
      if (next >= 0 && next <= last) void act("", "PATCH", { slide: next });
    },
    [act, slide, last, turn, buzzing, misses],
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

  // Le son suit ce qui vient de se passer, d'où que vienne la nouvelle
  const before = useRef<Screen | undefined>(undefined);
  useEffect(() => {
    const was = before.current;
    before.current = screen;
    if (!hostKey || !screen || was?.kind !== "photo") return;
    if (screen.kind === "reveal" && was.buzz && screen.winner) play("right");
    if (screen.kind !== "photo") return;
    if (screen.misses > was.misses) play("wrong");
    // Moins de ratés qu'avant : la parole est rendue à quelqu'un, ce n'est pas un nouveau buzz
    if (screen.buzz && !(was.buzz && was.turn === screen.turn) && screen.misses >= was.misses) {
      buzzedAt.current = Date.now();
      play("buzz");
    }
  }, [screen, hostKey]);

  // Papiers et scotchs sont chargés pendant que les gens s'inscrivent : aucun n'apparaît en retard
  useEffect(() => {
    const kept = (Object.keys(sizes) as ScrapName[])
      .filter((name) => /^(fond|scotch|trophee)/.test(name))
      .map((name) => Object.assign(new Image(), { src: scrapUrl(name) }));
    return () => void kept.splice(0);
  }, []);

  if (problem === "missing") {
    return (
      <main style={fondStyle(accueil.fond)} className="flex h-dvh flex-col items-center justify-center gap-6 p-6 text-center text-papier">
        <h1 className="font-titre text-grand">Cette partie n&apos;existe pas, ou elle est terminée.</h1>
        <Link href="/cest-qui" className={buttonClass}>En lancer une nouvelle</Link>
      </main>
    );
  }
  if (!view || !screen) return <main style={fondStyle(accueil.fond)} className="h-dvh" aria-busy />;

  const photo = screen.kind === "photo" || screen.kind === "reveal" ? screen : null;
  return (
    <main className="relative h-dvh overflow-hidden">
      {/* La nouvelle page se fond par-dessus l'ancienne, sans passer par le noir */}
      <AnimatePresence initial={false}>
        <m.section
          // Une photo et sa réponse partagent la même page
          key={photo ? photo.number : screen.kind}
          className="scene absolute inset-0 isolate"
          style={fondStyle(photo ? decorOf(photo.number).fond : accueil.fond)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          {screen.kind === "lobby" && <LobbySlide code={code} qr={qr} players={view.players} onKick={hostKey ? (id) => act("/joueurs", "DELETE", { id }) : undefined} />}
          {photo && <PhotoSlide view={view} screen={photo} skew={skew} qr={qr} />}
          {screen.kind === "final" && <FinalSlide screen={screen} />}
        </m.section>
      </AnimatePresence>
      {(error || problem === "offline") && (
        <p role="alert" className="etiquette absolute top-3 left-1/2 z-10 -translate-x-1/2">
          {error ?? "Connexion perdue, on réessaie…"}
        </p>
      )}
      {loading && screen.kind === "lobby" && !error && problem !== "offline" && (
        <p role="status" className="etiquette absolute top-3 left-1/2 z-10 -translate-x-1/2">
          Les photos arrivent… {loading.done} sur {loading.total}
        </p>
      )}
      {hostKey && <Controls view={view} onNext={() => move(1)} onBack={() => move(-1)} onFullscreen={toggleFullscreen} />}
    </main>
  );
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}
