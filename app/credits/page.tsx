import type { Metadata } from "next";
import Link from "next/link";
import { fondStyle } from "../components/scrap/Scrap";
import { buttonClass } from "../components/ui/Button";
import { materials, memes } from "../data/credits";

export const metadata: Metadata = { title: "Crédits" };

export default function CreditsPage() {
  return (
    <main style={{ ...fondStyle("rose"), backgroundAttachment: "fixed" }} className="flex min-h-dvh flex-col items-center gap-8 p-5 py-10">
      {/* Page entière plutôt que déchirée : la déchirure s'étirerait avec la longueur de la liste */}
      <div className="pose w-full max-w-3xl bg-papier px-7 py-12 md:px-20 md:py-20">
        <h1 className="font-titre text-5xl">D’où viennent les images</h1>
        <p className="mt-4">Les mèmes appartiennent à leurs auteurs. Modèles trouvés sur <a href="https://imgflip.com/memetemplates" target="_blank" rel="noreferrer" className="underline underline-offset-4">Imgflip</a>, GIF trouvés sur <a href="https://tenor.com/" target="_blank" rel="noreferrer" className="underline underline-offset-4">Tenor</a>.</p>
        <ul className="mt-6 flex flex-col gap-2">
          {memes.map((m) => (
            <li key={m.title}>
              {m.title}
              {m.from && <span className="text-sm opacity-75"> ({m.from})</span>}
            </li>
          ))}
        </ul>
        <h2 className="mt-10 font-titre text-3xl">Papiers et scotchs</h2>
        <p className="mt-3">De vraies matières, du domaine public ou libres de droits (CC0).</p>
        <ul className="mt-6 flex flex-col gap-2">
          {materials.map((c) => (
            <li key={c.title}>
              <a href={c.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{c.title}</a>
              <span className="text-sm opacity-75"> ({c.from})</span>
            </li>
          ))}
        </ul>
      </div>
      <Link href="/" className={buttonClass}>Retour à l&apos;accueil</Link>
    </main>
  );
}
