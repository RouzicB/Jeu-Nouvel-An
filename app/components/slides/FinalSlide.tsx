import { collages } from "../../data/collages";
import { site } from "../../data/site";
import { fr } from "../../lib/typo";
import type { Screen } from "../../types";
import { Planche } from "../scrap/Planche";
import SlideLayout from "./SlideLayout";

/** Dernière slide : le palmarès de la soirée */
export default function FinalSlide({ screen }: { screen: Extract<Screen, { kind: "final" }> }) {
  const { prizes, champions } = screen;
  // Toute la soirée jouée : une vingtaine de prix, parfois sur deux lignes quand il y a égalité
  const serre = prizes.length > 12;
  return (
    <SlideLayout large images={<Planche collage={collages.final} />}>
      <h1 className={`font-titre ${serre ? "text-[length:calc(var(--text-geant)*0.75)] leading-none" : "text-geant"}`}>{fr(site.ending)}</h1>
      <p className={`feutre text-grand ${serre ? "mt-[1vh] leading-[1.1]" : "mt-[2vh]"}`}>
        {champions ? (
          <>
            palme de la soirée, avec {champions.count}&nbsp;prix&nbsp;: {champions.names}
          </>
        ) : (
          "Aucun vote, aucun prix. Vous êtes irréprochables, ou très lents."
        )}
      </p>
      {prizes.length > 0 && (
        <dl className={`mt-auto grid gap-x-[2.2vw] ${serre ? "grid-cols-4 gap-y-[1vh]" : "grid-cols-3 gap-y-[2.2vh]"}`}>
          {prizes.map((p) => (
            <div key={p.prize}>
              <dt className="text-note leading-tight opacity-65">{p.prize}</dt>
              <dd className={`font-titre ${serre ? "line-clamp-2 text-[length:calc(var(--text-salon)*0.9)] leading-[1.12]" : "mt-[0.4vh] text-salon leading-tight"}`}>{p.names}</dd>
            </div>
          ))}
        </dl>
      )}
    </SlideLayout>
  );
}
