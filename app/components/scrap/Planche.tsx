import type { CSSProperties, ReactNode } from "react";
import { formes } from "../../data/formes";
import sizes from "../../data/scrap-sizes.json";
import { fr } from "../../lib/typo";
import type { Cliche, Collage, Place, Scotch } from "../../types";
import { Fenetre, Photo, PhotoPolaroid, Rond, Scrap, Telephone } from "./Scrap";

/** Pose un élément : centre en % de la zone, largeur en % d'écran 16/9, rotation en degrés */
export const posee = ({ x, y, w, r }: Pick<Place, "x" | "y" | "w" | "r">): CSSProperties => ({
  position: "absolute",
  left: `${x}%`,
  top: `${y}%`,
  width: `calc(var(--u) * ${w})`,
  transform: `translate(-50%, -50%) rotate(${r}deg)`,
});

/** Légende sur un bout de papier, pour les images sans bord où écrire. `taille` en % d'écran 16/9. */
function Papier({ taille = 2, className = "", style, children }: { taille?: number; className?: string; style?: CSSProperties; children: string }) {
  return (
    <span className={`feutre pose block w-max bg-white px-[0.55em] pt-[0.32em] pb-[0.26em] leading-none whitespace-nowrap ${className}`} style={{ fontSize: `calc(var(--u) * ${taille})`, ...style }}>
      {fr(children)}
    </span>
  );
}

/** Une photo trop haute pour sa place est réduite */
function ajuster(place: Place, { src }: Cliche): Place {
  const [width, height] = sizes[src];
  return place.h ? { ...place, w: Math.min(place.w, (place.h * width) / height) } : place;
}

function contenu(cliche: Cliche, { cadre, w }: Place, scotch?: Scotch): ReactNode {
  const image = <Scrap name={cliche.src} className="h-auto w-full object-cover" />;
  switch (cadre) {
    case "polaroid":
      return <PhotoPolaroid cliche={cliche} scotch={scotch} petit={w < 16} />;
    case "photo":
      return <Photo scotch={scotch}>{image}</Photo>;
    case "rond":
      return <Rond cliche={cliche} />;
    case "telephone":
      return <Telephone>{image}</Telephone>;
    case "fenetre":
      return <Fenetre titre={cliche.legende}>{image}</Fenetre>;
    default:
      return image;
  }
}

/** La légende d'une image : à cheval sur le bord du bas, ou sur un côté */
function Legende({ place: { cadre, w, r, cote }, children }: { place: Place; children: string }) {
  if (cote) {
    return (
      <Papier className="absolute top-1/2" style={{ [cote === "droite" ? "left" : "right"]: "84%", transform: `rotate(${cote === "droite" ? 3 : -4}deg)` }}>
        {children}
      </Papier>
    );
  }
  return (
    <Papier taille={w < 18 ? 1.75 : 2.2} className={`absolute left-1/2 ${cadre === "telephone" ? "bottom-1/4" : "bottom-0"}`} style={{ transform: `translate(-50%, 45%) rotate(${r > 0 ? -5 : 2}deg)` }}>
      {children}
    </Papier>
  );
}

/** Une image à sa place, dans son cadre, avec sa légende */
export function Piece({ cliche, place: prevue, scotch }: { cliche: Cliche; place: Place; scotch?: Scotch }) {
  const place = ajuster(prevue, cliche);
  if (place.cadre === "plein") {
    return (
      <>
        {/* Dépasse un peu à gauche, sous la feuille déchirée */}
        <Scrap name={cliche.src} cadrage={cliche.cadrage} className="absolute top-0 right-0 h-full w-[108%] max-w-none object-cover" />
        {cliche.legende && (
          <div style={{ ...posee(place), width: "max-content" }}>
            <Papier taille={2.9}>{cliche.legende}</Papier>
          </div>
        )}
      </>
    );
  }
  if (place.cadre === "bandeau") {
    return (
      <div className="pose absolute right-0 w-[108%] -translate-y-1/2 bg-white py-[calc(var(--u)*0.8)]" style={{ top: `${place.y}%` }}>
        {contenu(cliche, place)}
        {/* Sur le bord du haut : en bas, elle toucherait les boutons */}
        {cliche.legende && (
          <Papier taille={2.5} className="absolute top-0 right-[10%]" style={{ transform: `translateY(-50%) rotate(${place.r}deg)` }}>
            {cliche.legende}
          </Papier>
        )}
      </div>
    );
  }
  return (
    <div style={posee(place)}>
      {contenu(cliche, place, place.scotch ? scotch : undefined)}
      {place.cadre !== "polaroid" && place.cadre !== "fenetre" && cliche.legende && <Legende place={place}>{cliche.legende}</Legende>}
    </div>
  );
}

/** Bande de photomaton ; les légendes débordent d'un côté puis de l'autre */
function Bande({ images, place }: { images: Cliche[]; place: Place }) {
  return (
    <div style={posee(place)}>
      <div className="pose @container">
        <div className="flex flex-col gap-[5cqw] bg-white p-[6cqw]">
          {images.map((c) => (
            <div key={c.src} className="aspect-square overflow-hidden">
              <Scrap name={c.src} cadrage={c.cadrage} className="size-full object-cover" />
            </div>
          ))}
        </div>
      </div>
      {images.map((c, i) => (
        <Papier key={c.src} className="absolute" style={{ top: `${(i + 0.78) * (100 / images.length)}%`, [i % 2 ? "right" : "left"]: "72%", transform: `rotate(${i % 2 ? -6 : 2}deg)` }}>
          {c.legende ?? ""}
        </Papier>
      ))}
    </div>
  );
}

/** Des images qui remplissent tout le côté, séparées par un trait blanc : la première prend la largeur, et la deuxième aussi quand elles ne sont que deux */
function Cases({ images, places }: { images: Cliche[]; places: Place[] }) {
  return (
    <div className="absolute inset-y-0 right-0 grid w-[108%] grid-cols-2 grid-rows-2 gap-[calc(var(--u)*0.7)] bg-white">
      {images.map((c, i) => (
        <div key={c.src} className={`relative min-h-0 ${i === 0 || images.length === 2 ? "col-span-2" : ""}`}>
          <Scrap name={c.src} cadrage={c.cadrage} className="absolute inset-0 size-full object-cover" />
          {c.legende && (
            <Papier taille={places[i].w < 18 ? 1.9 : 2.5} className={`absolute left-1/2 ${i === 0 ? "bottom-[13%]" : "bottom-[24%]"}`} style={{ transform: `translate(-50%, 50%) rotate(${places[i].r}deg)` }}>
              {c.legende}
            </Papier>
          )}
        </div>
      ))}
    </div>
  );
}

/** Le côté images d'une slide, selon la forme choisie dans collages.ts */
export function Planche({ collage }: { collage: Collage }) {
  const places: Place[] = formes[collage.forme];
  if (collage.forme === "bande") return <Bande images={collage.images} place={places[0]} />;
  if (places[0].cadre === "case") return <Cases images={collage.images} places={places} />;
  return collage.images.slice(0, places.length).map((cliche, i) => <Piece key={cliche.src} cliche={cliche} place={places[i]} scotch={collage.scotch} />);
}

/** L'image du résultat, au-dessus des scores : sa hauteur est la même quel que soit son format */
export function ImageResultat({ collage: { resultat, scotch } }: { collage: Collage }) {
  const place: Place = {
    polaroid: { cadre: "polaroid" as const, x: 52, y: 27, w: 19.5, r: 3, scotch: true },
    photo: { cadre: "photo" as const, x: 52, y: 25.5, w: 29, h: 20, r: -3, scotch: true },
    rond: { cadre: "rond" as const, x: 52, y: 25.5, w: 21.5, r: 0 },
  }[resultat.cadre];
  return <Piece cliche={resultat} place={place} scotch={scotch} />;
}
