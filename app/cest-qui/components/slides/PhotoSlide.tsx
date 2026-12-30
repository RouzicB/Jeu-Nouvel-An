"use client";

import type { ReactNode } from "react";
import { m } from "framer-motion";
import { decorOf } from "../../data/decor";
import { remarkOf } from "../../lib/remarks";
import { fitted, fr } from "../../lib/typo";
import { usePhoto } from "../../lib/usePhoto";
import { useVideo } from "../../lib/useVideo";
import type { Player, RoomView, Score, Screen } from "../../types";
import Film from "../scrap/Film";
import Pixels from "../scrap/Pixels";
import { posee, Tirage } from "../scrap/Scrap";
import Avatar from "../../../components/ui/Avatar";
import SlideLayout from "./SlideLayout";

type Searching = Extract<Screen, { kind: "photo" }>;
type Reveal = Extract<Screen, { kind: "reveal" }>;

interface Props {
  view: RoomView;
  screen: Searching | Reveal;
  skew: number;
  qr: ReactNode;
}

/** Place laissée à la photo, en % d'écran 16/9 */
const ROOM = { w: 53, h: 39.5 };
/** Le classement n'en montre pas plus : au-delà, les lignes seraient trop petites pour être lues du canapé */
const MAX_ROWS = 8;

const appear = (delay: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.35 } });

/** La photo et sa réponse sont une seule et même slide : l'image reste en place et finit de se préciser */
export default function PhotoSlide({ view, screen, skew, qr }: Props) {
  const image = usePhoto(screen.photo);
  const film = useVideo(screen.photo);
  const searching = screen.kind === "photo" ? screen : null;
  const { scotch } = decorOf(screen.number);
  const ratio = image ? image.naturalWidth / image.naturalHeight : 1;
  const width = Math.min(ROOM.w, ROOM.h * ratio);

  return (
    <SlideLayout
      size="photo"
      images={
        <div style={posee({ x: 52, y: 46.5, w: width + 2.2, r: screen.number % 2 ? 1.2 : -1.2 })}>
          <Tirage
            scotch={scotch}
            legende={
              screen.kind === "reveal" ? (
                <m.span key="nom" {...appear(1)} style={{ fontSize: fitted(screen.name, { room: width, max: 4.6, em: 0.46 }) }}>
                  {fr(screen.name)}
                </m.span>
              ) : (
                <span className="text-[calc(var(--u)*3.4)] opacity-35">?</span>
              )
            }
          >
            <div className="relative overflow-hidden bg-encre/8" style={{ aspectRatio: ratio }}>
              {image && <Pixels image={image} clock={searching?.clock} skew={skew} duration={view.duration} sharp={!searching} className="size-full" />}
              {film && !searching && <Film src={film} />}
              {image === null && (
                <p className="grid size-full place-items-center p-[2vw] text-center text-salon">
                  Ce navigateur n&apos;a pas accès à cette photo. Affiche la partie sur l&apos;ordinateur qui l&apos;a lancée.
                </p>
              )}
            </div>
          </Tirage>
        </div>
      }
    >
      <p className="etiquette self-start text-note">
        Photo {screen.number} sur {screen.total}
      </p>
      {screen.kind === "reveal" ? (
        <Answer screen={screen} code={view.code} />
      ) : screen.buzz ? (
        <Buzzed key={screen.turn} player={screen.buzz} />
      ) : (
        <Search screen={screen} view={view} qr={qr} />
      )}
    </SlideLayout>
  );
}

function Search({ screen, view, qr }: { screen: Searching; view: RoomView; qr: ReactNode }) {
  const missed = view.players.find((p) => p.id === screen.missed);
  return (
    <>
      <div className="my-auto">
        <h1 className="font-titre text-geant">C’est qui&nbsp;?</h1>
        <p className="feutre mt-[3vh] text-grand leading-[1.1]">{fr(missed ? `raté, ${missed.name} ! on continue…` : "buzze dès que tu sais")}</p>
      </div>
      {/* Les retardataires peuvent encore entrer */}
      <div className="flex items-end gap-[1vw] text-note">
        <div className="size-[min(11vh,6.8vw)] opacity-80">{qr}</div>
        <p className="leading-snug">
          En retard&nbsp;?
          <br />
          Code {view.code}
        </p>
      </div>
    </>
  );
}

const nameSize = (name: string) => fitted(name, { room: 26, max: 6.6, em: 0.58, wrap: true });

function Buzzed({ player }: { player: Player }) {
  return (
    <m.div className="my-auto" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 22 }}>
      <Avatar player={player} className="pose w-[19vh]" />
      <h1 className="mt-[3vh] font-titre leading-[1.05]" style={{ fontSize: nameSize(player.name) }} role="status">
        {player.name}
      </h1>
      <p className="feutre mt-[1.5vh] text-grand">a buzzé, on t’écoute&nbsp;!</p>
    </m.div>
  );
}

function Answer({ screen, code }: { screen: Reveal; code: string }) {
  const { winner, standings } = screen;
  return (
    <>
      <m.div className="my-auto" {...appear(winner ? 0.1 : 1.2)}>
        {winner && <Avatar player={winner} className="pose mb-[2vh] w-[13vh]" />}
        <h1 className="font-titre leading-[1.05]" style={{ fontSize: nameSize(winner?.name ?? "Personne") }}>
          {winner?.name ?? "Personne"}
        </h1>
        {winner && <p className="etiquette mt-[1.5vh] text-salon">+ 1 point</p>}
        <m.p className="feutre mt-[2.5vh] text-grand leading-[1.1]" {...appear(1.6)}>
          {remarkOf(screen, code)}
        </m.p>
      </m.div>
      <Standings scores={standings.filter((s) => s.points > 0)} />
    </>
  );
}

function Standings({ scores }: { scores: Score[] }) {
  if (scores.length === 0) return null;
  const top = scores.slice(0, MAX_ROWS);
  const row = `${Math.min(4.6, 27 / top.length)}vh`;
  return (
    <m.ol className="bg-white px-[1vw] py-[1.2vh] shadow-[0_1px_4px_rgb(40_25_20/0.18)]" style={{ fontSize: `min(var(--text-salon), calc(${row} * 0.72))` }} {...appear(1.6)}>
      {top.map((s) => (
        <li key={s.id} className="flex items-center gap-[0.6vw] leading-none" style={{ height: row }}>
          <span className="w-[1.6em] shrink-0 pt-[0.12em] opacity-60">{s.rank}.</span>
          <Avatar player={s} className="h-[80%]" />
          <span className="min-w-0 flex-1 truncate pt-[0.12em] leading-[1.2]">{s.name}</span>
          <span className="shrink-0 pt-[0.12em] tabular-nums">{s.points}</span>
        </li>
      ))}
    </m.ol>
  );
}
