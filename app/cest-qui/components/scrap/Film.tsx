"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "../../../components/ui/Button";

/** Le temps de lire la réponse avant que la vidéo parte, en ms */
export const WAIT = 3000;

/** La vidéo d'où vient l'image devinée : elle prend sa place peu après la réponse, avec le son. Un clic la met en pause, ou la rejoue. */
export default function Film({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [blocked, setBlocked] = useState(false);

  /** Le navigateur refuse le son tant que personne n'a cliqué ni appuyé sur une touche, par exemple après un rechargement */
  const start = () => video.current?.play().then(() => setBlocked(false), () => setBlocked(true));

  useEffect(() => {
    const timer = setTimeout(start, WAIT);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <video
        ref={video}
        src={src}
        preload="auto"
        playsInline
        title="Cliquer pour mettre en pause ou revoir"
        onPlaying={() => setStarted(true)}
        onClick={() => (video.current?.paused ? start() : video.current?.pause())}
        className={`absolute inset-0 size-full cursor-pointer object-cover transition-opacity duration-500 ${started ? "" : "pointer-events-none opacity-0"}`}
      />
      {blocked && !started && (
        <button type="button" onClick={start} className={`${buttonClass} absolute top-1/2 left-1/2 -translate-1/2!`}>
          Lancer la vidéo
        </button>
      )}
    </>
  );
}
