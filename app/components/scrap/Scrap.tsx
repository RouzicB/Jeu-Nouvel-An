import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import sizes from "../../data/scrap-sizes.json";
import { fr } from "../../lib/typo";
import type { Cliche, Fond, ScrapName, Scotch } from "../../types";

/** Les dimensions dans l'adresse : une image remplacée par une autre n'est pas confondue avec l'ancienne, gardée par le navigateur */
export const scrapUrl = (name: ScrapName, fixe = false) => `/scrap/${name}${fixe ? "-fixe" : ""}.webp?${sizes[name].slice(0, 2).join("x")}`;

/** Image de collage, purement décorative : ignorée des lecteurs d'écran. Les GIF ont une version fixe, pour qui a réduit les animations. */
export function Scrap({ name, className = "", cadrage }: { name: ScrapName; className?: string; cadrage?: string }) {
  const [width, height, anime] = sizes[name];
  const image = <Image src={scrapUrl(name)} alt="" width={width} height={height} loading="eager" draggable={false} className={className} style={{ aspectRatio: `${width} / ${height}`, objectPosition: cadrage }} />;
  if (!anime) return image;
  return (
    <picture className="contents">
      <source media="(prefers-reduced-motion: reduce)" srcSet={scrapUrl(name, true)} />
      {image}
    </picture>
  );
}

const cover = (name: ScrapName): CSSProperties => ({ backgroundImage: `url(${scrapUrl(name)})`, backgroundSize: "cover", backgroundPosition: "center" });

export const fondStyle = (fond: Fond): CSSProperties => cover(`fond-${fond}`);

const BORD_DROIT = "top-0 left-full -ml-px h-full w-[5.4vh]";
const BORD_HAUT = "bottom-full left-0 -mb-px h-auto w-full";

/** La feuille qui porte le texte. Un seul côté est déchiré : à droite sur grand écran, en haut sur téléphone (« auto » : selon l'écran). */
export function Feuille({ bord, className = "", children }: { bord: "droit" | "haut" | "auto"; className?: string; children: ReactNode }) {
  return (
    <div className={`pose ${className}`} style={cover("feuille")}>
      {bord !== "haut" && <Scrap name="bord-droit" className={`absolute max-w-none ${BORD_DROIT} ${bord === "auto" ? "max-md:hidden" : ""}`} />}
      {bord !== "droit" && <Scrap name="bord-haut" className={`absolute max-w-none ${BORD_HAUT} ${bord === "auto" ? "md:hidden" : ""}`} />}
      {children}
    </div>
  );
}

/** Bout de scotch au milieu du bord haut ; se mesure sur la largeur de la photo */
const Bout = ({ scotch }: { scotch: Scotch }) => <Scrap name={`scotch-${scotch}`} className="absolute -top-[5cqw] left-1/2 h-auto w-[34cqw] -translate-x-1/2 -rotate-2" />;

interface CadreProps {
  scotch?: Scotch;
  className?: string;
  children: ReactNode;
}

/** Polaroid. Toutes ses mesures suivent sa largeur. `petit` : légende plus grosse, pour rester lisible. */
export function Polaroid({ legende, scotch, petit = false, className = "", children }: CadreProps & { legende?: ReactNode; petit?: boolean }) {
  return (
    <div className={`pose @container ${className}`}>
      <div className="relative bg-white p-[4.5cqw] pb-0">
        <div className="aspect-square overflow-hidden">{children}</div>
        <div className={`feutre flex items-center justify-center text-center leading-none whitespace-nowrap ${petit ? "h-[19cqw] text-[12.5cqw]" : "h-[16cqw] text-[9cqw]"}`}>{legende}</div>
        {scotch && <Bout scotch={scotch} />}
      </div>
    </div>
  );
}

export function PhotoPolaroid({ cliche, ...props }: { cliche: Cliche; scotch?: Scotch; petit?: boolean; className?: string }) {
  return (
    <Polaroid legende={cliche.legende && fr(cliche.legende)} {...props}>
      <Scrap name={cliche.src} cadrage={cliche.cadrage} className="size-full object-cover" />
    </Polaroid>
  );
}

/** Tirage à bord blanc, au format de l'image */
export function Photo({ scotch, className = "", children }: CadreProps) {
  return (
    <div className={`pose @container ${className}`}>
      <div className="relative bg-white p-[3cqw]">
        {children}
        {scotch && <Bout scotch={scotch} />}
      </div>
    </div>
  );
}

/** Photo ronde, découpée aux ciseaux */
export function Rond({ cliche, className = "" }: { cliche: Cliche; className?: string }) {
  return (
    <div className={`pose @container ${className}`}>
      <div className="aspect-square overflow-hidden rounded-full bg-white p-[3cqw]">
        <Scrap name={cliche.src} cadrage={cliche.cadrage} className="size-full rounded-full object-cover" />
      </div>
    </div>
  );
}

/** Une fenêtre d'ordinateur ; son titre est écrit dans la barre */
export function Fenetre({ titre = "", children }: { titre?: string; children: ReactNode }) {
  return (
    <div className="pose @container">
      <div className="bg-white p-[2cqw] pt-0">
        <div className="flex h-[9cqw] items-center gap-[1.6cqw]">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[2.6cqw] rounded-full border-[0.4cqw] border-encre" />
          ))}
          <span className="ml-[1.5cqw] pt-[0.6cqw] text-[4.6cqw] leading-none whitespace-nowrap">{fr(titre)}</span>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Une capture dans son téléphone */
export function Telephone({ children }: { children: ReactNode }) {
  return (
    <div className="pose @container">
      <div className="overflow-hidden rounded-[11cqw] bg-encre p-[3.5cqw]">
        <div className="overflow-hidden rounded-[8cqw]">{children}</div>
      </div>
    </div>
  );
}
