/** Plus grand côté gardé : assez pour une télé 4K, où la photo n'occupe qu'une partie de l'écran */
const MAX_SIDE = 1600;

/** Redessine une image en JPEG, réduite si besoin : c'est aussi ce qui efface le lieu et la date qu'elle contient */
export function toJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d")!;
  // Un PNG transparent aurait un fond noir en JPEG
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("vide"))), "image/jpeg", 0.88));
}
