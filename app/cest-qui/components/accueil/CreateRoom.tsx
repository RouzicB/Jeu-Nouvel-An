"use client";

import Link from "next/link";
import { essaiCartes } from "../../data/essai";
import { useAlbum } from "../../lib/album";
import { plural } from "../../lib/typo";
import { useLaunch } from "../../lib/useLaunch";
import Button, { buttonClass } from "../../../components/ui/Button";

const lien = "min-h-11 underline underline-offset-4 disabled:opacity-50";

/** Lancer la partie si l'album est prêt, sinon le préparer ; et une série d'essai, pour voir */
export default function CreateRoom() {
  const found = useAlbum();
  const album = found?.cards;
  const locked = found?.session.status === "locked";
  const { launch, busy, error } = useLaunch();
  const ready = album && album.length > 0 && album.every((c) => c.name.trim());

  return (
    // La place est gardée le temps de lire l'album
    <div className={`flex min-h-28 flex-col items-start gap-3 ${album ? "" : "invisible"}`}>
      {ready ? (
        <Button onClick={() => launch(album)} disabled={busy}>{busy ? "On prépare la salle…" : `Lancer la partie (${plural(album.length, "photo")})`}</Button>
      ) : (
        <Link href="/cest-qui/photos" className={buttonClass}>{locked ? "Ouvrir l'album" : album?.length ? "Finir de préparer les photos" : "Choisir les photos"}</Link>
      )}
      <div className="flex flex-wrap gap-x-6">
        {ready && <Link href="/cest-qui/photos" className={`${lien} inline-flex items-center`}>Modifier les photos</Link>}
        <button type="button" className={lien} disabled={busy} onClick={() => launch(essaiCartes)}>Essayer avec des mèmes</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
