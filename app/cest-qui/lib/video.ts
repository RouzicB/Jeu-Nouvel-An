import { toJpeg } from "./draw";

/** Au-delà, la vidéo est considérée comme illisible (en ms) */
const PATIENCE = 20_000;
/** Après un déplacement, temps laissé à l'image pour arriver (en ms) */
const LATE = 1500;

export const isVideo = (file: File) => file.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name);

/** Va à cet instant, et attend que l'image y soit : juste après « seeked », une vidéo 4K peut encore donner du noir */
export function goTo(video: HTMLVideoElement, at: number): Promise<void> {
  return new Promise((resolve) => {
    let arrived = false;
    let drawn = false;
    const check = () => arrived && drawn && resolve();
    video.requestVideoFrameCallback?.(() => {
      drawn = true;
      check();
    });
    video.addEventListener(
      "seeked",
      () => {
        arrived = true;
        check();
        // L'image affichée était déjà la bonne : aucune autre ne viendra
        setTimeout(resolve, LATE);
      },
      { once: true },
    );
    video.currentTime = at;
  });
}

export const snapshot = (video: HTMLVideoElement) => toJpeg(video, video.videoWidth, video.videoHeight);

/** Une première image clé, prise au tiers : ni le doigt sur le bouton au début, ni le sol à la fin. On peut en choisir une autre dans l'album. */
export async function keyFrame(file: Blob): Promise<{ image: Blob; at: number }> {
  const video = document.createElement("video");
  const url = URL.createObjectURL(file);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const image = async () => {
      await new Promise<void>((resolve, reject) => {
        video.onloadeddata = () => resolve();
        video.onerror = () => reject(new Error("illisible"));
        video.muted = true;
        video.preload = "auto";
        video.src = url;
      });
      // Format de l'image inconnu du navigateur : il n'y aurait que le son
      if (!video.videoWidth) throw new Error("sans image");
      const at = Number.isFinite(video.duration) ? video.duration / 3 : 0;
      await goTo(video, at);
      return { image: await snapshot(video), at };
    };
    const late = new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new Error("trop long")), PATIENCE)));
    return await Promise.race([image(), late]);
  } finally {
    clearTimeout(timer);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
