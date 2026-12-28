import Link from "next/link";
import { fondStyle, PhotoPolaroid } from "./components/scrap/Scrap";
import { buttonClass } from "./components/ui/Button";
import { collages } from "./data/collages";

export default function NotFound() {
  const { fond, scotch, images } = collages.gps;
  return (
    <main style={fondStyle(fond)} className="flex min-h-dvh flex-col items-center justify-center p-5 text-center">
      <PhotoPolaroid cliche={images[0]} scotch={scotch} className="mb-10 w-64 -rotate-2" />
      <h1 className="font-titre text-4xl">Qui est le plus perdu&nbsp;?</h1>
      <p className="feutre mt-3 mb-7 text-2xl">Toi, apparemment. Cette page n&apos;existe pas.</p>
      <Link href="/" className={buttonClass}>Retour à l&apos;accueil</Link>
    </main>
  );
}
