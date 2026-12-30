"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { emojis } from "../../data/emojis";
import { palette } from "../../data/palette";
import { readAvatar } from "../../lib/avatar";
import { squarePhoto } from "../../lib/photo";
import Avatar from "../ui/Avatar";
import { buttonClass } from "../ui/Button";

interface Props {
  name: string;
  /** Un émoji, une photo (« data:… »), ou rien */
  value: string | null;
  onChange: (value: string | null) => void;
}

const caseClass = (chosen: boolean) =>
  `aspect-square w-full pt-1 text-center text-2xl leading-none shadow-[0_1px_3px_rgb(40_25_20/0.18)] transition-transform active:scale-95 ${chosen ? "bg-encre text-papier" : "bg-white"}`;

/** Une photo ou un émoji, au choix ; l'un remplace l'autre */
export default function AvatarPicker({ name, value, onChange }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const chosen = value ? readAvatar(value) : null;
  const photo = chosen && "photo" in chosen;
  /** L'émoji choisi dans la palette, hors de la grille : il prend la place du « + » */
  const other = value && !photo && !emojis.includes(value) ? value : null;

  const pick = (next: string | null) => {
    setError(null);
    setOpen(false);
    onChange(next);
  };
  /** Retoucher l'émoji choisi l'enlève */
  const toggle = (emoji: string) => pick(emoji === value ? null : emoji);

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      pick(await squarePhoto(file));
    } catch (e) {
      setError((e as Error).message);
    }
    // Reprendre la même photo doit marcher aussi
    input.value = "";
  };

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="feutre mb-3 text-2xl leading-snug">Une photo ou un émoji, si tu veux&nbsp;:</legend>
      <div className="flex items-center gap-4">
        <Avatar player={{ name, ...chosen }} className="w-16" />
        <label className={`${buttonClass} cursor-pointer text-sm has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-encre`}>
          {photo ? "Autre photo" : "Mettre une photo"}
          <input type="file" accept="image/*" onChange={load} className="sr-only" />
        </label>
        {photo && (
          <button type="button" onClick={() => pick(null)} className="min-h-11 underline underline-offset-4">
            Retirer
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="grid grid-cols-7 gap-1.5">
        {emojis.map((emoji) => (
          <button key={emoji} type="button" aria-pressed={emoji === value} onClick={() => toggle(emoji)} className={caseClass(emoji === value)}>
            {emoji}
          </button>
        ))}
        <button type="button" aria-label={other ? `${other}, choisir un autre émoji` : "Tous les émojis"} aria-expanded={open} onClick={() => setOpen(!open)} className={caseClass(open || other !== null)}>
          {open ? "×" : (other ?? "+")}
        </button>
      </div>
      {open && <Palette value={value} onPick={toggle} />}
    </fieldset>
  );
}

/** Tous les émojis, une catégorie à la fois. Pas de champ à remplir : un ordinateur n'a pas de clavier à émojis. */
function Palette({ value, onPick }: { value: string | null; onPick: (emoji: string) => void }) {
  const [tab, setTab] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // Elle s'ouvre sous la grille, souvent plus bas que l'écran
  useEffect(() => {
    // Les accolades comptent : les navigateurs récents renvoient ici une promesse, que React prendrait pour un nettoyage
    box.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, []);

  return (
    <div ref={box} className="scroll-mb-4 bg-white p-1.5 shadow-[0_1px_4px_rgb(40_25_20/0.2)]">
      <div className="grid grid-cols-8 border-b border-encre/15 pb-1.5">
        {palette.map(({ nom, icone }, i) => (
          <button
            key={nom}
            type="button"
            aria-label={nom}
            aria-pressed={i === tab}
            onClick={() => {
              setTab(i);
              list.current?.scrollTo?.({ top: 0 });
            }}
            className="h-11 border-b-3 border-transparent text-xl leading-none aria-pressed:border-encre"
          >
            {icone}
          </button>
        ))}
      </div>
      <div ref={list} role="group" aria-label={palette[tab].nom} className="grid h-64 grid-cols-7 content-start overflow-y-auto overscroll-contain pt-1">
        {palette[tab].emojis.map((emoji) => (
          <button key={emoji} type="button" aria-pressed={emoji === value} onClick={() => onPick(emoji)} className="h-11 text-2xl leading-none active:scale-90 aria-pressed:bg-encre">
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
