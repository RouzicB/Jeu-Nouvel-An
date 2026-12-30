import type { Metadata } from "next";
import Album from "../components/album/Album";
import { fondStyle } from "../components/scrap/Scrap";

export const metadata: Metadata = { title: "Les photos" };

export default function PhotosPage() {
  return (
    <main style={{ ...fondStyle("ciel"), backgroundAttachment: "fixed" }} className="flex min-h-dvh flex-col items-center p-3 py-8 md:p-5 md:py-10">
      <div className="pose w-full max-w-5xl bg-papier px-6 py-10 md:px-16 md:py-16">
        <h1 className="font-titre text-5xl">Les photos à deviner</h1>
        <p className="mt-4 max-w-2xl">
          Ajoute tes photos et tes vidéos, et écris le nom sur chaque polaroid. D&apos;une vidéo, on devine une image, puis la vidéo passe en entier après la réponse. Tout reste dans ce navigateur, sur cet ordinateur&nbsp;: prépare l&apos;album là où tu lanceras la partie.
        </p>
        <Album />
      </div>
    </main>
  );
}
