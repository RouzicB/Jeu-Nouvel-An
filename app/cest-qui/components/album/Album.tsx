"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { DURATIONS } from "../../data/site";
import { addPhotos, emptyAlbum, removePhoto, renamePhoto, shuffleAlbum, useAlbum } from "../../lib/album";
import { joinNames, plural } from "../../lib/typo";
import { useDuration, useLaunch } from "../../lib/useLaunch";
import { droppedFiles } from "../../lib/drop";
import { usePhoto } from "../../lib/usePhoto";
import { durationStorage, store } from "../../lib/useStored";
import { isVideo } from "../../lib/video";
import type { CarteAlbum } from "../../types";
import { Polaroid } from "../scrap/Scrap";
import Button, { buttonClass } from "../../../components/ui/Button";
import ImageCle from "./ImageCle";

/** Même limite que le serveur (lib/room.ts) */
const MAX_PHOTOS = 100;
const lien = "min-h-11 underline underline-offset-4";

/** La page où on prépare les photos : on les dépose, et on écrit le nom sur chaque polaroid */
export default function Album() {
  const album = useAlbum();
  const duration = useDuration();
  const { launch, busy, error } = useLaunch();
  const [adding, setAdding] = useState<{ done: number; total: number } | null>(null);
  const [refused, setRefused] = useState<File[]>([]);
  const [over, setOver] = useState(false);

  const add = async (files: FileList | File[]) => {
    const list = [...files];
    const total = list.length;
    if (total === 0) return;
    setAdding({ done: 0, total });
    setRefused(await addPhotos(list, (done) => setAdding({ done, total })));
    setAdding(null);
  };

  // Une image copiée sur le web se colle directement, sans l'enregistrer
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData?.files.length) return;
      e.preventDefault();
      void add(e.clipboardData.files);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  if (!album) return <div className="min-h-96" aria-busy />;
  const unnamed = album.filter((c) => !c.name.trim()).length;
  const tooMany = album.length > MAX_PHOTOS;

  return (
    <>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void droppedFiles(e.dataTransfer).then(add);
        }}
        className={`mt-8 flex cursor-pointer flex-col items-center gap-4 border-2 border-dashed border-encre px-6 py-10 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-encre ${over ? "bg-encre/10" : "bg-white/50"}`}
      >
        <span className={buttonClass}>{adding ? `On développe… ${adding.done} sur ${adding.total}` : "Ajouter des photos ou des vidéos"}</span>
        <span>ou dépose-les ici, même tout un dossier, ou colle une image copiée (Ctrl + V)</span>
        <input
          type="file"
          accept="image/*,video/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const input = e.target;
            void add([...(input.files ?? [])]);
            // Reprendre la même photo doit marcher aussi
            input.value = "";
          }}
        />
      </label>
      {refused.length > 0 && (
        <p role="alert" className="mt-4">
          Impossible d&apos;ouvrir {joinNames(refused.map((f) => f.name))}.
          {refused.some((f) => !isVideo(f)) && " Les photos d'iPhone en .HEIC sont à enregistrer en JPEG d'abord."}
          {refused.some(isVideo) && " Ce navigateur ne lit pas ce format de vidéo : essaie avec Chrome ou Edge, sur cet ordinateur."}
        </p>
      )}

      {album.length > 0 && (
        <>
          <ol className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {album.map((carte, i) => (
              <Tirage key={carte.id} carte={carte} number={i + 1} />
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-x-6">
            <button type="button" className={lien} onClick={shuffleAlbum}>Mélanger l&apos;ordre</button>
            <button
              type="button"
              className={lien}
              onClick={() => {
                if (window.confirm(`Retirer les ${album.length} photos de l'album ?`)) void emptyAlbum();
              }}
            >
              Tout retirer
            </button>
          </div>
        </>
      )}

      <fieldset className="mt-10">
        <legend className="feutre mb-3 text-2xl">La photo devient nette en…</legend>
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map((d) => (
            <label key={d} className="cursor-pointer bg-white px-4 pt-3 pb-2 shadow-[0_1px_4px_rgb(40_25_20/0.2)] has-checked:bg-encre has-checked:text-papier has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-encre">
              <input type="radio" name="duree" className="sr-only" checked={d === duration} onChange={() => store(durationStorage, String(d))} />
              {d} secondes
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-10 flex flex-col items-start gap-3">
        <Button onClick={() => launch(album)} disabled={busy || album.length === 0 || unnamed > 0 || tooMany}>
          {busy ? "On prépare la salle…" : album.length > 0 ? `Lancer la partie (${plural(album.length, "photo")})` : "Lancer la partie"}
        </Button>
        {unnamed > 0 && <p>Il manque le nom de {plural(unnamed, "photo")}.</p>}
        {tooMany && <p>{MAX_PHOTOS} photos maximum.</p>}
        {error && <p role="alert">{error}</p>}
        <Link href="/cest-qui" className={`${lien} inline-flex items-center`}>Retour à l&apos;accueil</Link>
      </div>
    </>
  );
}

/** Un polaroid de l'album, avec son nom à écrire au feutre */
function Tirage({ carte: { id, name, at }, number }: { carte: CarteAlbum; number: number }) {
  const image = usePhoto(id, at);
  const [choosing, setChoosing] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  /** Entrée : on passe au nom de la photo suivante */
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const fields = [...document.querySelectorAll<HTMLInputElement>("input[data-nom]")];
    const next = fields[fields.indexOf(e.currentTarget) + 1];
    if (next) next.focus();
    else e.currentTarget.blur();
  };

  return (
    <li className="relative">
      <Polaroid
        legende={
          <input
            ref={field}
            data-nom
            value={name}
            onChange={(e) => renamePhoto(id, e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={60}
            placeholder="c'est qui ?"
            aria-label={`Nom de la photo ${number}`}
            className="h-full w-full bg-transparent text-center text-[max(10cqw,1.25rem)] outline-none placeholder:text-encre/40 focus-visible:shadow-[inset_0_-3px_0_var(--encre)]"
          />
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- image locale, déjà réduite */}
        {image ? <img src={image.src} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center bg-encre/8 p-3 text-center text-sm">{image === null && "Image perdue : retire-la et remets-la."}</div>}
      </Polaroid>
      <button type="button" aria-label={name ? `Retirer ${name}` : `Retirer la photo ${number}`} title="Retirer" onClick={() => removePhoto(id)} className="etiquette absolute -top-3 -right-3 grid! size-11 place-items-center p-0! text-xl">
        ×
      </button>
      {at !== undefined && (
        <button type="button" onClick={() => setChoosing(true)} className={`${lien} mt-2 block w-full text-sm`}>
          Vidéo&nbsp;: choisir l&apos;image
        </button>
      )}
      {choosing && at !== undefined && <ImageCle id={id} at={at} onClose={() => setChoosing(false)} />}
    </li>
  );
}
