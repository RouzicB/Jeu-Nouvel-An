import Link from "next/link";
import CreateRoom from "./components/accueil/CreateRoom";
import Devinette from "./components/accueil/Devinette";
import { Feuille, fondStyle } from "./components/scrap/Scrap";
import { accueil } from "./data/decor";
import { site } from "./data/site";
import { fr } from "./lib/typo";

export default function HomePage() {
  return (
    <main style={fondStyle(accueil.fond)} className="flex min-h-dvh flex-col overflow-hidden md:relative md:block md:h-dvh">
      {/* Téléphone : la photo en haut, la feuille en dessous */}
      <div className="max-md:mx-auto max-md:mt-10 max-md:mb-14 max-md:w-60 max-md:rotate-2 md:absolute md:inset-y-0 md:right-0 md:grid md:w-[40%] md:place-items-center">
        <Devinette className="md:w-[min(25vw,50vh)] md:rotate-3" />
      </div>
      <Feuille bord="auto" className="relative flex-1 md:absolute md:inset-y-0 md:left-0 md:w-[59%]">
        <div className="flex h-full flex-col gap-7 px-7 pt-6 pb-8 md:gap-[4vh] md:pt-[27vh] md:pr-[4vw] md:pb-[5vh] md:pl-[6vw]">
          <h1 className="font-titre text-5xl leading-none md:text-geant">{fr(site.name)}</h1>
          <p className="feutre text-2xl leading-snug md:text-grand">Une photo en gros pixels, un buzzer dans chaque poche.</p>
          <CreateRoom />
          <nav className="mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-6 text-sm">
            <Link href="/" className="underline underline-offset-4">Changer de jeu</Link>
            <Link href="/credits" className="underline underline-offset-4 opacity-70">D&apos;où viennent les images</Link>
          </nav>
        </div>
      </Feuille>
    </main>
  );
}
