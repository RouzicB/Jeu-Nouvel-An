import type { ReactNode } from "react";
import { fondStyle, Scrap } from "../../../components/scrap/Scrap";
import type { Fond, Scotch } from "../../types";

/** Les papiers du site, et ce que ce jeu y ajoute */
export { Feuille, fondStyle, PhotoPolaroid, Polaroid, Scrap, scrapUrl } from "../../../components/scrap/Scrap";
export { posee } from "../../../components/scrap/Planche";

/** Le grand tirage de la télé, au format de la photo : une bande blanche en bas attend le nom. À poser dans une « scene ». */
export function Tirage({ scotch, legende, children }: { scotch: Scotch; legende: ReactNode; children: ReactNode }) {
  return (
    <div className="pose">
      <div className="relative bg-white p-[calc(var(--u)*1.1)] pb-0">
        {children}
        <div className="feutre flex h-[calc(var(--u)*6.2)] items-center justify-center leading-none whitespace-nowrap">{legende}</div>
        <Scrap name={`scotch-${scotch}`} className="absolute top-[calc(var(--u)*-1.6)] left-1/2 h-auto w-[calc(var(--u)*11)] -translate-x-1/2 -rotate-2" />
      </div>
    </div>
  );
}

/** Une pastille de papier découpée aux ciseaux : le buzzer du téléphone */
export function Pastille({ fond, className = "", children }: { fond: Fond; className?: string; children: ReactNode }) {
  return (
    <span className={`pose @container block aspect-square rounded-full bg-white p-[3.5%] ${className}`}>
      <span style={fondStyle(fond)} className="grid size-full place-items-center rounded-full">{children}</span>
    </span>
  );
}
