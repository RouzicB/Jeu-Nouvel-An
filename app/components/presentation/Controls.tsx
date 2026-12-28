import type { ReactNode } from "react";
import type { RoomView } from "../../types";

const NEXT_LABEL = { lobby: "Commencer", question: "Voir le résultat", result: "Suite", final: "" } as const;

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-6 ${flip ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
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

/** Barre du bas, visible seulement sur l'écran qui présente */
export default function Controls({ view, onMove, onFullscreen }: { view: RoomView; onMove: (step: 1 | -1) => void; onFullscreen: () => void }) {
  const { screen, slide, slideCount } = view;
  return (
    <nav aria-label="Présentation" className="absolute right-[2vw] bottom-[2.5vh] flex items-center gap-2">
      <IconButton label="Plein écran (F)" onClick={onFullscreen}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </IconButton>
      <IconButton label="Slide précédente" onClick={() => onMove(-1)} disabled={slide === 0}>
        <Arrow flip />
      </IconButton>
      {slide < slideCount - 1 && (
        <button type="button" onClick={() => onMove(1)} className="flex h-[clamp(2rem,4.6vh,3rem)] items-center gap-3 border border-papier/40 bg-encre px-5 pt-1 tracking-wider text-papier uppercase transition hover:-translate-y-0.5">
          {NEXT_LABEL[screen.kind]}
          <Arrow />
        </button>
      )}
    </nav>
  );
}
