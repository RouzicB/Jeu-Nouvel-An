import type { ReactNode } from "react";
import { Feuille } from "../scrap/Scrap";

/** Le texte sur la feuille à gauche, les images à droite sur la couleur. « photo » : presque toute la place va à l'image. */
const sizes = {
  photo: { images: "w-[66%]", feuille: "w-[34%]", marge: "pr-[1.6vw] pl-[3.4vw]" },
  moitie: { images: "w-[40%]", feuille: "w-[59%]", marge: "pr-[3.5vw] pl-[5vw]" },
};

export default function SlideLayout({ images, size = "moitie", children }: { images: ReactNode; size?: keyof typeof sizes; children: ReactNode }) {
  const { images: zone, feuille, marge } = sizes[size];
  return (
    <>
      <div className={`absolute inset-y-0 right-0 ${zone}`}>{images}</div>
      <Feuille bord="droit" className={`absolute inset-y-0 left-0 ${feuille}`}>
        <div className={`flex h-full flex-col pt-[7.5vh] pb-[6.5vh] ${marge}`}>{children}</div>
      </Feuille>
    </>
  );
}
