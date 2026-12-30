"use client";

import { useEffect, useState, type ReactNode } from "react";
import { accueil, decorOf } from "../../data/decor";
import { site } from "../../data/site";
import { fr, plural } from "../../lib/typo";
import { useRoom } from "../../lib/useRoom";
import { useSecondsLeft } from "../../lib/useSecondsLeft";
import { playerStorage, store, useStored } from "../../lib/useStored";
import { useWakeLock } from "../../lib/useWakeLock";
import type { Cliche, RoomView, Screen } from "../../types";
import { Feuille, fondStyle, Pastille, PhotoPolaroid } from "../scrap/Scrap";
import Avatar from "../../../components/ui/Avatar";
import BuzzPanel from "./BuzzPanel";
import JoinForm from "./JoinForm";

/** La télé donne la réponse la première : le téléphone attend le même temps qu'elle, en ms */
const SUSPENSE = 1200;

/** Le téléphone : un prénom, puis il suit tout seul la slide affichée à l'écran */
export default function PhoneGame({ code, initial = null }: Readonly<{ code: string; initial?: RoomView | null }>) {
  const token = useStored(playerStorage(code));
  const { view, skew, problem, apply } = useRoom(code, token, initial);
  const wait = useSecondsLeft(view?.me?.blockedUntil ?? 0, skew);
  const [refusal, setRefusal] = useState<string | null>(null);
  useWakeLock();

  if (problem === "missing") {
    return (
      <Shell>
        <Message title="Partie introuvable" text="Scanne à nouveau le QR code à l'écran." />
      </Shell>
    );
  }
  if (!view) return <Shell>{problem === "offline" ? <Message title="Pas de réseau" text="On réessaie tout seul, garde cette page ouverte." /> : null}</Shell>;

  const { screen, me } = view;
  const offline = problem === "offline";
  if (!me) {
    return (
      <Shell view={view} offline={offline} hero={<Souvenir cliche={{ src: "leon" }} className="w-36" />}>
        <JoinForm
          code={code}
          onJoin={(newToken, next) => {
            apply(next);
            store(playerStorage(code), newToken);
          }}
        />
      </Shell>
    );
  }
  switch (screen.kind) {
    case "lobby":
      return (
        <Shell view={view} offline={offline} hero={<Souvenir cliche={{ src: "leon", legende: "bienvenue beauté ❤️" }} className="w-60" />}>
          <Message title={`C'est bon, ${me.name} !`} text="Garde cette page ouverte : ton buzzer apparaît avec la première photo." />
        </Shell>
      );
    case "photo":
      return (
        <Shell view={view} offline={offline} hero={<BuzzPanel code={code} token={token!} screen={screen} me={me} wait={wait} apply={apply} onError={setRefusal} />}>
          <Status screen={screen} me={me} wait={wait} refusal={refusal} />
        </Shell>
      );
    case "reveal":
      // key : une nouvelle réponse repart avec son suspense
      return <Verdict key={screen.number} view={view} screen={screen} me={me} offline={offline} />;
    case "final":
      return <Final view={view} screen={screen} me={me} offline={offline} />;
  }
}

function Shell({ view, offline, hero, children }: { view?: RoomView; offline?: boolean; hero?: ReactNode; children: ReactNode }) {
  const screen = view?.screen;
  const { fond } = screen?.kind === "photo" || screen?.kind === "reveal" ? decorOf(screen.number) : accueil;
  const me = view?.me;
  return (
    <main style={fondStyle(fond)} className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="flex items-center justify-between gap-3 p-4">
        <span className="etiquette text-xs">{fr(site.name)}</span>
        {me && (
          <span className="etiquette flex! items-center gap-2 text-xs">
            <Avatar player={me} className="-my-2 w-7" />
            {me.name}, {plural(me.points, "pt")}
          </span>
        )}
      </header>
      {offline && <p role="status" className="etiquette self-center text-xs">Connexion perdue, on réessaie…</p>}
      {hero && <div className={`grid place-items-center px-4 py-6 ${me ? "flex-1" : ""}`}>{hero}</div>}
      <Feuille bord="haut" className={`relative mt-6 ${me && hero ? "" : "flex-1"}`}>
        <div className="mx-auto flex min-h-[11.5rem] w-full max-w-md flex-col gap-5 px-6 pt-5 pb-10">{children}</div>
      </Feuille>
    </main>
  );
}

const Souvenir = ({ cliche, className }: { cliche: Cliche; className: string }) => (
  <div aria-hidden>
    <PhotoPolaroid cliche={cliche} scotch={accueil.scotch} className={`rotate-2 ${className}`} />
  </div>
);

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div role="status">
      <h1 className="font-titre text-4xl leading-tight wrap-anywhere">{fr(title)}</h1>
      <p className="feutre mt-3 text-2xl leading-snug">{fr(text)}</p>
    </div>
  );
}

/** Sous le buzzer : où on en est */
function Status({ screen: { buzz, missed }, me, wait, refusal }: { screen: Extract<Screen, { kind: "photo" }>; me: NonNullable<RoomView["me"]>; wait: number; refusal: string | null }) {
  const mine = buzz?.id === me.id;
  useEffect(() => {
    if (mine) navigator.vibrate?.([80, 50, 160]);
  }, [mine]);

  if (mine) return <Message title="À toi !" text="Dis ta réponse bien fort, tout le monde t'écoute." />;
  if (buzz) return <Message title={`${buzz.name} a buzzé`} text="Buzzer bloqué. Si c'est faux, il revient." />;
  if (refusal) return <Message title="Oups" text={refusal} />;
  if (wait > 0) return <Message title="Raté !" text="Patience, ton buzzer revient." />;
  if (missed === me.id) return <Message title="Raté !" text="Tu peux retenter ta chance." />;
  return <Message title="C'est qui ?" text="Regarde l'écran, et buzze dès que tu sais." />;
}

type EndProps<K extends Screen["kind"]> = { view: RoomView; screen: Extract<Screen, { kind: K }>; me: NonNullable<RoomView["me"]>; offline: boolean };

function Verdict({ view, screen, me, offline }: EndProps<"reveal">) {
  const { winner, name, number } = screen;
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), SUSPENSE);
    return () => clearTimeout(timer);
  }, []);
  const mine = winner?.id === me.id;
  const hero = (
    <Pastille fond={decorOf(number + 1).fond} className="w-52">
      {winner ? <Avatar player={winner} className="w-[52cqw]" /> : <span className="font-titre text-[45cqw]">?</span>}
    </Pastille>
  );
  return (
    <Shell view={view} offline={offline} hero={hero}>
      {!revealed ? (
        <Message title={winner ? "Bonne réponse !" : "Buzzers bloqués"} text="Regarde l'écran, la photo arrive…" />
      ) : (
        <Message title={name} text={mine ? "Un point pour toi. Quel œil !" : winner ? `Un point pour ${winner.name}. La suite arrive.` : "Personne n'a trouvé. La suite arrive."} />
      )}
    </Shell>
  );
}

function Final({ view, screen, me, offline }: EndProps<"final">) {
  const score = screen.standings.find((s) => s.id === me.id);
  const first = score && score.points > 0 && score.rank === 1;
  const place = score && (score.rank === 1 ? "Première place" : score.rank === 2 ? "Deuxième place" : score.rank === 3 ? "Troisième place" : `Place n° ${score.rank}`);
  return (
    <Shell view={view} offline={offline} hero={<Souvenir cliche={first ? { src: "trophee", legende: "c'est toi !" } : { src: "leon", legende: "à la prochaine" }} className="w-60" />}>
      {!score || score.points === 0 ? (
        <Message title="Zéro point" text="L'important, c'est de participer. Paraît-il." />
      ) : (
        <Message title={`${place} !`} text={`${plural(score.points, "photo")} trouvée${score.points > 1 ? "s" : ""}.${first ? " Personne n'a fait mieux." : ""}`} />
      )}
    </Shell>
  );
}
