"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { collageOf } from "../../data/collages";
import { site } from "../../data/site";
import { collageIdOf } from "../../lib/deck";
import { fr, joinNames } from "../../lib/typo";
import { useRoom } from "../../lib/useRoom";
import { playerStorage, store, useStored } from "../../lib/useStored";
import type { RoomView } from "../../types";
import { Feuille, fondStyle, PhotoPolaroid, Rond } from "../scrap/Scrap";
import { buttonClass } from "../ui/Button";
import JoinForm from "./JoinForm";
import VotePanel from "./VotePanel";

/** Le téléphone : un prénom, puis il suit tout seul la slide affichée à l'écran */
export default function PhoneGame({ code }: Readonly<{ code: string }>) {
  const token = useStored(playerStorage(code));
  const { view, problem, apply } = useRoom(code, token);

  if (problem === "missing") {
    return (
      <Shell>
        <Message title="Soirée introuvable" text="Vérifie le code, ou scanne à nouveau le QR code à l'écran." />
        <Link href="/" className={`${buttonClass} self-start`}>Entrer un autre code</Link>
      </Shell>
    );
  }
  if (!view) return <Shell>{problem === "offline" ? <Message title="Pas de réseau" text="On réessaie tout seul, garde cette page ouverte." /> : null}</Shell>;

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

function Shell({ view, offline, children }: { view?: RoomView; offline?: boolean; children: ReactNode }) {
  const collage = collageOf(view ? collageIdOf(view.screen) : "accueil");
  const voting = view?.me && view.screen.kind === "question";
  const cliche = view?.screen.kind === "result" ? collage.resultat : collage.images[0];
  return (
    <main style={fondStyle(collage.fond)} className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="flex items-center justify-between gap-3 p-4">
        <span className="etiquette text-xs">{site.name}</span>
        {view?.me && <span className="etiquette text-xs">{view.me.name}</span>}
      </header>
      {offline && <p role="status" className="etiquette self-center text-xs">Connexion perdue, on réessaie…</p>}
      {/* Pendant le vote, la place va aux prénoms : l'image se réduit */}
      <div aria-hidden className="flex justify-center">
        {voting ? (
          <Rond cliche={cliche} className="-mb-2 w-28" />
        ) : (
          <PhotoPolaroid cliche={cliche} scotch={collage.scotch} className="mt-5 mb-9 w-60 rotate-2" />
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
  switch (screen.kind) {
    case "lobby":
      return <Message title={`C'est bon, ${me!.name} !`} text="Garde cette page ouverte : la première question arrive bientôt." />;
    case "question":
      // key : une nouvelle question repart d'un panneau neuf
      return <VotePanel key={screen.number} code={view.code} token={token} text={screen.text} players={players} me={me!} apply={apply} />;
    case "result": {
      const elected = screen.winners.some((w) => w.id === me!.id);
      if (screen.winners.length === 0) return <Message title="Personne n'a voté" text="Le résultat est à l'écran, et il est décevant." />;
      return elected ? (
        <Message title="C'est toi !" text="Le peuple a parlé. Lève la tête, tout le monde te regarde." />
      ) : (
        <Message title={joinNames(screen.winners.map((w) => w.name))} text="Tu l'as échappé belle. La suite arrive à l'écran." />
      );
    }
    case "final":
      return <Message title={site.ending} text="Merci d'avoir joué. Pour les réclamations, revenez l'année prochaine." />;
  }
}
