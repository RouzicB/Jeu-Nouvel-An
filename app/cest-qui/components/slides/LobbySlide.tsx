import type { ReactNode } from "react";
import { AnimatePresence, m } from "framer-motion";
import { accueil } from "../../data/decor";
import { site } from "../../data/site";
import { fr, plural } from "../../lib/typo";
import type { Player } from "../../types";
import { PhotoPolaroid, Polaroid, posee } from "../scrap/Scrap";
import Avatar from "../../../components/ui/Avatar";
import SlideLayout from "./SlideLayout";

interface Props {
  code: string;
  qr: ReactNode;
  players: Player[];
  /** Absent si cet écran ne commande pas la présentation */
  onKick?: (id: string) => void;
}

/** Première slide : on scanne, et les prénoms arrivent sur la feuille */
export default function LobbySlide({ code, qr, players, onKick }: Props) {
  // Au-delà d'une vingtaine d'invités, les prénoms rapetissent pour tenir à l'écran
  const size = players.length > 18 ? "text-note" : "text-salon";
  return (
    <SlideLayout
      images={
        <>
          <div style={posee({ x: 53, y: 37, w: 27, r: 2 })}>
            <Polaroid scotch={accueil.scotch} legende={<span className="font-machine tracking-wider">Code {code}</span>}>
              <div className="size-full p-[7%]">{qr}</div>
            </Polaroid>
          </div>
          <div style={posee({ x: 26, y: 78, w: 14.5, r: -4 })}>
            <PhotoPolaroid cliche={{ src: "leon", legende: "à toi de buzzer" }} petit />
          </div>
        </>
      }
    >
      <h1 className="font-titre text-geant whitespace-nowrap">{fr(site.name)}</h1>
      <p className="mt-[3vh] text-salon">
        Scanne le QR code et entre ton prénom&nbsp;: ton téléphone devient un buzzer
      </p>
      <p className="feutre mt-[6vh] text-grand" aria-live="polite">
        {players.length === 0 ? "on attend les premiers courageux…" : `${plural(players.length, "personne")} dans la partie`}
      </p>
      <ul className={`mt-[1.5vh] flex min-h-0 flex-wrap content-start gap-[1vh] overflow-y-auto pb-1 ${size}`}>
        <AnimatePresence>
          {players.map((p) => (
            <m.li
              key={p.id}
              className="flex items-center gap-[0.5em] bg-white py-[0.3em] pr-[0.8em] pl-[0.4em] shadow-[0_1px_3px_rgb(40_25_20/0.18)]"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Avatar player={p} className="w-[1.6em]" />
              <span className="pt-[0.15em]">{p.name}</span>
              {onKick && (
                <button type="button" aria-label={`Retirer ${p.name}`} title="Retirer de la partie" onClick={() => onKick(p.id)} className="-mr-2 -ml-[0.5em] px-2 opacity-45 transition hover:opacity-100">
                  ×
                </button>
              )}
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </SlideLayout>
  );
}
