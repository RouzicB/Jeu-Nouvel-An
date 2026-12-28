import type { ReactNode } from "react";
import { Feuille } from "../scrap/Scrap";

/** Mise en page commune : le texte sur la feuille à gauche, les images à droite sur la couleur */
export default function SlideLayout({ images, large = false, children }: { images: ReactNode; large?: boolean; children: ReactNode }) {
  return (
    <>
      <div className={`absolute inset-y-0 right-0 ${large ? "w-[30%]" : "w-[40%]"}`}>{images}</div>
      <Feuille bord="droit" className={`absolute inset-y-0 left-0 ${large ? "w-[69%]" : "w-[59%]"}`}>
        <div className="flex h-full flex-col pt-[7.5vh] pr-[3.5vw] pb-[6.5vh] pl-[5vw]">{children}</div>
      </Feuille>
    </>
  );
}
