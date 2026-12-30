import type { ReactNode } from "react";
import Link from "next/link";
import Devinette from "./cest-qui/components/accueil/Devinette";
import { site as cestQui } from "./cest-qui/data/site";
import { Feuille, fondStyle, PhotoPolaroid } from "./components/scrap/Scrap";
import { site as quiEstLe } from "./data/site";
import { fr } from "./lib/typo";

const photo = "w-[min(56vw,24dvh)] ecran:w-[min(23vw,46vh)]";

/** La porte d'entrée du site : une question, deux photos à toucher */
export default function HomePage() {
  return (
    <main style={fondStyle("cerise")} className="relative flex min-h-dvh flex-col items-center justify-evenly gap-5 overflow-hidden px-6 py-6 ecran:grid ecran:grid-cols-[37%_1fr] ecran:gap-0 ecran:p-0">
      <Feuille bord="droit" className="absolute inset-y-0 left-0 hidden w-[37%] ecran:block">{null}</Feuille>
      <h1 className="relative font-titre text-[min(9.5vw,3.25rem)] leading-none whitespace-nowrap text-papier ecran:pl-[5vw] ecran:text-geant ecran:text-encre">
        On joue <br className="hidden ecran:inline" />
        {fr("à quoi ?")}
      </h1>
      <nav aria-label="Les jeux" className="flex flex-col items-center gap-6 ecran:flex-row ecran:justify-center ecran:gap-[5.5vw] ecran:pl-[5.4vh]">
        <Jeu href="/qui-est-le" nom={quiEstLe.name} texte="Tout le monde vote">
          <PhotoPolaroid cliche={{ src: "leon", legende: "le plus charmeur ?" }} scotch="etoiles" className={`${photo} -rotate-2`} />
        </Jeu>
        <Jeu href="/cest-qui" nom={cestQui.name} texte="Tout le monde buzze">
          <Devinette attente="?" className={`${photo} rotate-2`} />
        </Jeu>
      </nav>
    </main>
  );
}

function Jeu({ href, nom, texte, children }: { href: string; nom: string; texte: string; children: ReactNode }) {
  return (
    <Link href={href} className="group flex flex-col items-center text-center">
      <div className="transition-transform duration-300 group-hover:-translate-y-2">{children}</div>
      <h2 className="mt-3.5 font-titre text-3xl leading-none text-papier ecran:mt-[4.5vh] ecran:text-grand">{fr(nom)}</h2>
      <p className="mt-1.5 text-sm text-papier/80 ecran:mt-[1.2vh] ecran:text-salon">{texte}</p>
    </Link>
  );
}
