import { m } from "framer-motion";
import { accueil } from "../../data/decor";
import { site } from "../../data/site";
import { fitted, fr, plural } from "../../lib/typo";
import type { Score, Screen } from "../../types";
import { PhotoPolaroid, posee } from "../scrap/Scrap";
import Avatar from "../../../components/ui/Avatar";
import SlideLayout from "./SlideLayout";

/** Tailles des trois premières places, en % de la hauteur */
const FACES = ["w-[17vh]", "w-[13vh]", "w-[11vh]"];

/** Dernière slide : le classement de la partie */
export default function FinalSlide({ screen }: { screen: Extract<Screen, { kind: "final" }> }) {
  const scored = screen.standings.filter((s) => s.points > 0);
  const top = scored.slice(0, 3);
  const others = screen.standings.filter((s) => !top.includes(s));
  return (
    <SlideLayout
      images={
        <div style={posee({ x: 53, y: 45, w: 27, r: 3 })}>
          <PhotoPolaroid cliche={{ src: "trophee", legende: "quel œil !" }} scotch={accueil.scotch} />
        </div>
      }
    >
      <h1 className="font-titre text-geant">{fr(site.ending)}</h1>
      {top.length === 0 ? (
        <p className="feutre my-auto text-grand">Aucun point marqué. Il est temps de prendre rendez-vous chez l’ophtalmo.</p>
      ) : (
        <ol className="my-auto flex flex-col gap-[2.4vh]">
          {top.map((s, i) => (
            // Le suspense : la troisième place d'abord
            <m.li key={s.id} className="flex items-center gap-[2vw]" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + (top.length - 1 - i) * 0.9, duration: 0.4 }}>
              <span className="w-[2ch] text-question">{s.rank}</span>
              <span className="grid w-[17vh] shrink-0 place-items-center">
                <Avatar player={s} className={`pose ${FACES[i]}`} />
              </span>
              <span className="min-w-0">
                <Name score={s} max={i === 0 ? 6 : 4} />
                <span className="feutre mt-[0.6vh] block text-grand leading-none">
                  {plural(s.points, "point")}
                </span>
              </span>
            </m.li>
          ))}
        </ol>
      )}
      {others.length > 0 && (
        <m.ul className="flex flex-wrap gap-x-[1.6vw] gap-y-[0.6vh] text-salon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + top.length * 0.9 }}>
          {others.map((s) => (
            <li key={s.id} className="whitespace-nowrap">
              {s.points > 0 && <span className="opacity-60">{s.rank}. </span>}
              {s.name} <span className="opacity-60">({s.points})</span>
            </li>
          ))}
        </m.ul>
      )}
    </SlideLayout>
  );
}

const Name = ({ score: { name }, max }: { score: Score; max: number }) => (
  <span className="block font-titre leading-[1.05] whitespace-nowrap" style={{ fontSize: fitted(name, { room: 30, max, em: 0.58 }) }}>
    {name}
  </span>
);
