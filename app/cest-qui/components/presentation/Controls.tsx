import type { ReactNode } from "react";
import type { RoomView } from "../../types";

const ICONS = {
  next: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  right: "M4 13l5 5L20 6",
  wrong: "M6 6l12 12M18 6L6 18",
  full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid size-[clamp(2rem,4.6vh,3rem)] place-items-center border border-papier/40 bg-encre text-papier transition hover:-translate-y-0.5 disabled:opacity-40">
      {children}
    </button>
  );
}

function TextButton({ title, onClick, children }: { title: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" title={title} onClick={onClick} className="flex h-[clamp(2rem,4.6vh,3rem)] items-center gap-3 border border-papier/40 bg-encre px-5 pt-1 tracking-wider text-papier uppercase transition hover:-translate-y-0.5">
      {children}
    </button>
  );
}

interface Props {
  view: RoomView;
  onNext: () => void;
  onBack: () => void;
  onFullscreen: () => void;
}

/** Barre du bas, visible seulement sur l'écran qui présente. Quand quelqu'un a la parole, elle devient « Faux » et « Juste ». */
export default function Controls({ view: { screen, slide, slideCount }, onNext, onBack, onFullscreen }: Props) {
  const judging = screen.kind === "photo" && screen.buzz !== null;
  const next = { lobby: "Commencer", photo: "Voir la réponse", reveal: slide === slideCount - 2 ? "Voir le podium" : "Photo suivante", final: null }[screen.kind];
  const back = screen.kind === "photo" && screen.misses > 0 ? "Annuler le dernier « faux » (←)" : "Slide précédente (←)";
  return (
    <nav aria-label="Présentation" className="absolute right-[2vw] bottom-[2.5vh] flex items-center gap-2">
      <IconButton label="Plein écran (F)" onClick={onFullscreen}>
        <Icon name="full" />
      </IconButton>
      {judging ? (
        <>
          <TextButton title="Flèche gauche" onClick={onBack}>
            <Icon name="wrong" />
            Faux
          </TextButton>
          <TextButton title="Flèche droite" onClick={onNext}>
            <Icon name="right" />
            Juste
          </TextButton>
        </>
      ) : (
        <>
          <IconButton label={back} onClick={onBack} disabled={slide === 0}>
            <Icon name="back" />
          </IconButton>
          {next && (
            <TextButton title="Flèche droite" onClick={onNext}>
              {next}
              <Icon name="next" />
            </TextButton>
          )}
        </>
      )}
    </nav>
  );
}
