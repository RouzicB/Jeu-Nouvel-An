"use client";

import { useEffect, useState, type ReactNode } from "react";
import { collageOf, trophee } from "../../data/collages";
import { site } from "../../data/site";
import { collageIdOf, REVEAL } from "../../lib/deck";
import { comingUp, preload } from "../../lib/preload";
import { fr, joinNames } from "../../lib/typo";
import { useRoom } from "../../lib/useRoom";
import { playerStorage, store, useStored } from "../../lib/useStored";
import type { Player, RoomView } from "../../types";
import { Feuille, fondStyle, PhotoPolaroid, Rond } from "../scrap/Scrap";
import Avatar from "../ui/Avatar";
import JoinForm from "./JoinForm";
import VotePanel from "./VotePanel";

/** Le téléphone : un prénom, puis il suit tout seul la slide affichée à l'écran */
export default function PhoneGame({ code, initial = null }: Readonly<{ code: string; initial?: RoomView | null }>) {
  const token = useStored(playerStorage(code));
  const { view, problem, apply } = useRoom(code, token, initial);
  const slide = view?.slide;

  // Les images des slides suivantes arrivent pendant qu'on vote
  useEffect(() => {
    if (slide !== undefined) preload(comingUp(slide));
  }, [slide]);

  if (problem === "missing") {
    return (
      <Shell>
        <Message title="Soirée introuvable" text="Scanne à nouveau le QR code à l'écran." />
      </Shell>
    );
  }
  if (!view) return <Shell view={initial ?? undefined}>{problem === "offline" ? <Message title="Pas de réseau" text="On réessaie tout seul, garde cette page ouverte." /> : null}</Shell>;

  return (
    <Shell view={view} offline={problem === "offline"}>
      {view.me ? (
        <Content view={view} token={token!} apply={apply} />
      ) : (
        <JoinForm
          code={code}
          onJoin={(newToken, next) => {
            apply(next);
            store(playerStorage(code), newToken);
          }}
        />
      )}
    </Shell>
  );
}

/** La palme de la soirée, si elle revient à la personne qui tient ce téléphone */
function palmeOf({ screen, me }: RoomView) {
  const champions = screen.kind === "final" ? screen.champions : null;
  return me && champions?.ids.includes(me.id) ? champions : null;
}

function Shell({ view, offline, children }: { view?: RoomView; offline?: boolean; children: ReactNode }) {
  const collage = collageOf(view ? collageIdOf(view.screen) : "accueil");
  const voting = view?.me && view.screen.kind === "question";
  const cliche = view && palmeOf(view) ? trophee : view?.screen.kind === "result" ? collage.resultat : collage.images[0];
  return (
    <main style={fondStyle(collage.fond)} className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="flex items-center justify-between gap-3 p-4">
        <span className="etiquette text-xs">{site.name}</span>
        {view?.me && (
          <span className="etiquette flex! items-center gap-2 text-xs">
            <Avatar player={view.me} className="-my-2 w-7" />
            {view.me.name}
          </span>
        )}
      </header>
      {offline && <p role="status" className="etiquette self-center text-xs">Connexion perdue, on réessaie…</p>}
      {/* Pendant le vote et l'inscription, la place va à ce qu'il faut toucher : l'image se réduit */}
      <div aria-hidden className="flex justify-center">
        {voting ? (
          <Rond cliche={cliche} className="-mb-2 w-28" />
        ) : (
          <PhotoPolaroid cliche={cliche} scotch={collage.scotch} className={`mt-5 rotate-2 ${view?.me ? "mb-9 w-60" : "mb-6 w-40"}`} />
        )}
      </div>
      <Feuille bord="haut" className="relative mt-6 flex-1">
        <div className="mx-auto flex w-full max-w-md flex-col gap-5 px-6 pt-5 pb-10">{children}</div>
      </Feuille>
    </main>
  );
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h1 className="font-titre text-4xl leading-tight wrap-anywhere">{fr(title)}</h1>
      <p className="feutre mt-3 text-2xl leading-snug">{fr(text)}</p>
    </div>
  );
}

function Content({ view, token, apply }: { view: RoomView; token: string; apply: (view: RoomView) => void }) {
  const { screen, me, players } = view;
  const palme = palmeOf(view);
  switch (screen.kind) {
    case "lobby":
      return <Message title={`C'est bon, ${me!.name} !`} text="Garde cette page ouverte : la première question arrive bientôt." />;
    case "question":
      // key : une nouvelle question repart d'un panneau neuf
      return <VotePanel key={screen.number} code={view.code} token={token} text={screen.text} players={players} me={me!} apply={apply} />;
    case "result":
      return <Verdict key={screen.number} winners={screen.winners} me={me!} />;
    case "final":
      if (palme) return <Palme palme={palme} total={screen.prizes.length} players={players} me={me!} />;
      return <Message title={site.ending} text="Merci d'avoir joué. Pour les réclamations, revenez l'année prochaine." />;
  }
}

/** Le mot de la fin, seulement pour qui a gagné le plus de questions */
function Palme({ palme, total, players, me }: { palme: NonNullable<ReturnType<typeof palmeOf>>; total: number; players: Player[]; me: Player }) {
  const others = players.filter((p) => p.id !== me.id && palme.ids.includes(p.id));
  const score = `${palme.count} prix sur ${total}`;
  return (
    <Message
      title="La palme, c'est toi !"
      text={
        others.length > 0
          ? `${score}, à égalité avec ${joinNames(others.map((p) => p.name))}. Bonne année quand même !`
          : `${score} : personne n'a fait mieux. Ou pire. Bonne année quand même !`
      }
    />
  );
}

/** La télé annonce le nom la première : le téléphone fait durer le suspense aussi longtemps qu'elle */
function Verdict({ winners, me }: { winners: Player[]; me: Player }) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setRevealed(true), REVEAL * 1000 + 400);
    return () => clearTimeout(timer);
  }, []);

  if (winners.length === 0) return <Message title="Personne n'a voté" text="Le résultat est à l'écran, et il est décevant." />;
  if (!revealed) return <Message title="Les votes sont clos" text="Regarde l'écran, ça tombe…" />;
  return winners.some((w) => w.id === me.id) ? (
    <Message title="C'est toi !" text="Le peuple a parlé. Lève la tête, tout le monde te regarde." />
  ) : (
    <Message title={joinNames(winners.map((w) => w.name))} text="Tu l'as échappé belle. La suite arrive à l'écran." />
  );
}
