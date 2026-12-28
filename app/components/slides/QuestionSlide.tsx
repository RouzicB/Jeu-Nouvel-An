import type { ReactNode } from "react";
import { collageOf } from "../../data/collages";
import { plural } from "../../lib/typo";
import type { Screen } from "../../types";
import { Planche } from "../scrap/Planche";
import { fondStyle } from "../scrap/Scrap";
import SlideLayout from "./SlideLayout";

interface Props {
  screen: Extract<Screen, { kind: "question" }>;
  code: string;
  qr: ReactNode;
  playerCount: number;
}

export default function QuestionSlide({ screen, code, qr, playerCount }: Props) {
  const collage = collageOf(screen.id);
  const everyone = playerCount > 0 && screen.voted === playerCount;
  return (
    <SlideLayout images={<Planche collage={collage} />}>
      <p className="etiquette self-start text-note">
        Question {screen.number} sur {screen.total}
      </p>
      <h1 className="my-auto font-titre text-question">{screen.text}</h1>
      <div className="flex items-end gap-[4vw]">
        <div className="flex-1">
          <p className="feutre text-grand" aria-live="polite">
            {everyone ? "tout le monde a voté !" : `${plural(screen.voted, "vote")} sur ${playerCount}`}
          </p>
          <div className="mt-[1vh] h-[1.8vh] bg-encre/10">
            <div className="h-full transition-[width] duration-500" style={{ ...fondStyle(collage.fond), width: `${playerCount ? (screen.voted / playerCount) * 100 : 0}%` }} />
          </div>
        </div>
        {/* Les retardataires peuvent encore entrer */}
        <div className="flex items-end gap-[1.2vw] text-note">
          <p className="text-right leading-snug">
            En retard ?<br />
            Code {code}
          </p>
          <div className="size-[min(11vh,6.8vw)] opacity-80">{qr}</div>
        </div>
      </div>
    </SlideLayout>
  );
}
