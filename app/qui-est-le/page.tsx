import Link from "next/link";
import type { Metadata } from "next";
import CreateRoom from "../components/accueil/CreateRoom";
import { Planche } from "../components/scrap/Planche";
import { Feuille, fondStyle, PhotoPolaroid } from "../components/scrap/Scrap";
import { collages } from "../data/collages";
import { site } from "../data/site";

export const metadata: Metadata = { title: site.name };

const collage = collages.accueil;

/** L'accueil de « Qui est le… ? » */
export default function QuiEstLePage() {
  return (
    <main style={fondStyle(collage.fond)} className="flex min-h-dvh flex-col overflow-hidden md:scene md:relative md:block md:h-dvh">
      {/* Téléphone : la photo en haut, la feuille en dessous */}
      <PhotoPolaroid cliche={collage.images[0]} scotch={collage.scotch} className="mx-auto mt-10 mb-14 w-60 rotate-2 md:hidden" />
      <div className="absolute inset-y-0 right-0 w-[40%] max-md:hidden">
        <Planche collage={collage} />
      </div>
      <Feuille bord="auto" className="relative flex-1 md:absolute md:inset-y-0 md:left-0 md:w-[59%]">
        <div className="flex h-full flex-col gap-7 px-7 pt-6 pb-8 md:gap-[5vh] md:pt-[31vh] md:pr-[4vw] md:pb-[5vh] md:pl-[6vw]">
          <h1 className="font-titre text-5xl leading-none md:text-geant">{site.name}</h1>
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
