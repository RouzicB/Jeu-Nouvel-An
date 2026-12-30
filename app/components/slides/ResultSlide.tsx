import { m } from "framer-motion";
import { collageOf } from "../../data/collages";
import { REVEAL } from "../../lib/deck";
import { cited, plural } from "../../lib/typo";
import type { Screen } from "../../types";
import { ImageResultat, Planche } from "../scrap/Planche";
import { fondStyle } from "../scrap/Scrap";
import Avatar from "../ui/Avatar";
import SlideLayout from "./SlideLayout";
import WinnerNames from "./WinnerNames";

/** Au-delà, les lignes seraient trop petites pour être lues du canapé */
const MAX_BARS = 12;
/** Le tableau des scores, en % de la hauteur : plus il y a de prénoms, plus il monte vers la photo et plus ses lignes sont fines */
const tableau = (rows: number) => {
  const [top, space] = rows > 5 ? [50, 32] : [54, 28];
  return { top: `${top}vh`, row: `${Math.min(5.4, space / rows)}vh` };
};

export default function ResultSlide({ screen }: { screen: Extract<Screen, { kind: "result" }> }) {
  const { ranking, winners, votes } = screen;
  const collage = collageOf(screen.id);
  const top = ranking.slice(0, MAX_BARS);
  const rest = ranking.length - top.length;
  const { top: cardTop, row } = tableau(top.length);
  // En grand, au-dessus des prénoms ; une initiale n'y apprendrait rien
  const faces = cited(winners).filter((w) => w.photo || w.emoji);
  const faceSize = faces.length > 2 ? "w-[9vh]" : faces.length > 1 ? "w-[13vh]" : "w-[17vh]";
  // Les barres se remplissent d'abord ; le nom et la blague tombent ensuite
  const appear = (delay: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.4 } });

  return (
    <SlideLayout
      images={
        top.length === 0 ? (
          <Planche collage={collage} />
        ) : (
          <>
            <ImageResultat collage={collage} />
            <div className="pose absolute right-[7%] left-[11%] bg-white px-[1.4vw] pt-[2.2vh] pb-[1.6vh]" style={{ top: cardTop }}>
              <ol style={{ fontSize: `min(var(--text-salon), calc(${row} * 0.74))` }}>
                {top.map((s, i) => (
                  <li key={s.id} className="relative flex items-center gap-[0.6vw] px-[0.5vw] leading-none" style={{ height: row }}>
                    <m.div
                      className="absolute inset-y-[7%] left-0 origin-left"
                      style={{ ...fondStyle(collage.fond), width: `${(s.votes / ranking[0].votes) * 100}%` }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.3 + i * 0.05, duration: 0.6, ease: "easeOut" }}
                    />
                    {/* leading : les prénoms gardent leurs accents et leurs jambages malgré la coupe */}
                    <Avatar player={s} className="relative h-[80%]" />
                    <span className="relative min-w-0 flex-1 truncate pt-[0.12em] leading-[1.2]">{s.name}</span>
                    <span className="relative shrink-0 pt-[0.12em] tabular-nums">{plural(s.votes, "vote")}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-[1.2vh] px-[0.5vw] text-note opacity-70">
                {rest > 0 && `et ${plural(rest, "autre")}, `}
                {plural(votes, "vote")} au total
              </p>
            </div>
          </>
        )
      }
    >
      <p className="text-salon opacity-70">{screen.text}</p>
      <div className="my-auto">
        {faces.length > 0 && (
          <m.div className="mb-[2.5vh] flex gap-[1.2vw]" {...appear(REVEAL)}>
            {faces.map((w) => (
              <Avatar key={w.id} player={w} className={`pose ${faceSize}`} />
            ))}
          </m.div>
        )}
        {winners.length > 0 && (
          <m.h1 className="font-titre" {...appear(REVEAL)}>
            <WinnerNames names={winners.map((w) => w.name)} />
          </m.h1>
        )}
        <m.p className="feutre mt-[3.5vh] max-w-[46vw] text-grand" {...appear(winners.length > 0 ? REVEAL + 0.7 : 0.2)}>{screen.remark}</m.p>
      </div>
      {/* La place est gardée : le nom ne bouge pas quand la phrase arrive */}
      <div className="min-h-[6vh] text-salon">{screen.aside && <m.p {...appear(REVEAL + 1.6)}>{screen.aside}</m.p>}</div>
    </SlideLayout>
  );
}
