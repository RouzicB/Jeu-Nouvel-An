"use client";

import { useEffect, useRef } from "react";
import { cellsAt, gridOf, mosaic, progressOf } from "../../lib/pixels";
import type { Clock } from "../../types";

/** Durée de la mise au point quand la réponse tombe, en ms */
const FOCUS = 1100;

interface Props {
  image: HTMLImageElement;
  clock?: Clock;
  /** Avance de la montre de cet appareil sur celle du serveur, en ms */
  skew?: number;
  duration?: number;
  /** La réponse est tombée : la photo finit de se préciser d'un coup */
  sharp?: boolean;
  className?: string;
}

/** Copie de travail de la photo : assez fine pour les plus petits carrés, assez légère pour être relue à chaque palier */
const WORK_SIDE = 800;
const copies = new WeakMap<HTMLImageElement, ImageData>();

function copyOf(image: HTMLImageElement): ImageData | null {
  const known = copies.get(image);
  if (known) return known;
  const scale = Math.min(1, WORK_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const copy = context.getImageData(0, 0, canvas.width, canvas.height);
  copies.set(image, copy);
  return copy;
}

/** Dessine la photo en autant de points que de carrés ; c'est le navigateur qui agrandit chaque point, sans le flouter */
function draw(canvas: HTMLCanvasElement, image: HTMLImageElement, cells: number) {
  const { cols, rows } = gridOf(cells, image.naturalWidth, image.naturalHeight);
  if (canvas.width === cols && canvas.height === rows && canvas.dataset.drawn) return;
  const sharp = cols === image.naturalWidth && rows === image.naturalHeight;
  const copy = sharp ? null : copyOf(image);
  canvas.width = cols;
  canvas.height = rows;
  canvas.dataset.drawn = "1";
  canvas.style.imageRendering = sharp ? "auto" : "pixelated";
  const context = canvas.getContext("2d");
  if (copy) context?.putImageData(new ImageData(mosaic(copy, cols, rows), cols, rows), 0, 0);
  else context?.drawImage(image, 0, 0);
}

/** Une photo qui se précise avec le temps, des gros carrés à l'image nette */
export default function Pixels({ image, clock, skew = 0, duration = 1, sharp = false, className = "" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Où en est l'image à l'écran : la mise au point part de là */
  const shown = useRef(0);
  const base = clock?.base ?? 0;
  const since = clock?.since ?? null;

  useEffect(() => {
    let frame = 0;
    const from = shown.current;
    const start = performance.now();
    const tick = () => {
      const progress = sharp ? Math.min(1, from + ((1 - from) * (performance.now() - start)) / FOCUS) : progressOf({ base, since }, Date.now() - skew, duration);
      shown.current = progress;
      if (canvas.current) draw(canvas.current, image, cellsAt(progress));
      if (progress < 1 && (sharp || since !== null)) frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [image, base, since, skew, duration, sharp]);

  return <canvas ref={canvas} aria-hidden className={`block ${className}`} />;
}
