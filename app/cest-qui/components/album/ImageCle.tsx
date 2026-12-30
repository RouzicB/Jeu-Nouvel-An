"use client";

import { useEffect, useRef, useState } from "react";
import { setKeyImage } from "../../lib/album";
import { forgetPhoto } from "../../lib/usePhoto";
import { useVideo } from "../../lib/useVideo";
import { goTo, snapshot } from "../../lib/video";
import Button from "../../../components/ui/Button";

/** Une image toutes les 0,05 s : le pas du curseur, et des flèches du clavier */
const STEP = 0.05;

/** Choisir dans une vidéo l'image à deviner */
export default function ImageCle({ id, at: first, onClose }: { id: string; at: number; onClose: () => void }) {
  const src = useVideo(id);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [at, setAt] = useState(first);
  const [length, setLength] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => dialog.current?.showModal(), []);

  const keep = async () => {
    if (!video.current) return;
    setBusy(true);
    setFailed(false);
    try {
      await goTo(video.current, at);
      await setKeyImage(id, await snapshot(video.current), at);
      forgetPhoto(id);
      onClose();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="image-cle" className="m-auto w-[min(92vw,44rem)] bg-papier p-6 text-encre backdrop:bg-encre/70 md:p-8">
      <h2 id="image-cle" className="font-titre text-3xl">L’image à deviner</h2>
      <p className="mt-2">Déplace le curseur. La vidéo entière passera juste après la réponse.</p>
      <div className="mt-5 grid h-[52vh] place-items-center bg-encre/8">
        {src === undefined && <p className="p-4 text-center" role="status">La vidéo arrive…</p>}
        {src === null && <p className="p-4 text-center">Vidéo introuvable&nbsp;: recharge la page, ou retire-la et remets-la.</p>}
        {src && (
          <video
            ref={video}
            src={src}
            muted
            playsInline
            preload="auto"
            className="max-h-[52vh] max-w-full"
            onLoadedMetadata={(e) => {
              setLength(e.currentTarget.duration);
              e.currentTarget.currentTime = first;
            }}
          />
        )}
      </div>
      <input
        type="range"
        aria-label="Instant de la vidéo"
        min={0}
        max={Math.max(first, length - STEP)}
        step={STEP}
        value={at}
        disabled={!length}
        onChange={(e) => {
          const next = Number(e.target.value);
          setAt(next);
          if (video.current) video.current.currentTime = next;
        }}
        className="mt-5 h-11 w-full accent-encre"
      />
      {failed && <p role="alert" className="mt-3">Cette image n’a pas pu être enregistrée. Vérifie ta connexion et réessaie.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button onClick={keep} disabled={busy || !length}>Garder cette image</Button>
        <button type="button" onClick={onClose} className="min-h-11 underline underline-offset-4">Annuler</button>
      </div>
    </dialog>
  );
}
