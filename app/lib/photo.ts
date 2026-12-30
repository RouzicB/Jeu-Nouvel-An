const SIDE = 320;

function open(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Cette image ne s'ouvre pas. Essaie une autre photo, ou un émoji."));
    image.src = url;
  });
}

/**
 * Réduit une photo en petit carré, sur le téléphone : l'originale n'est jamais envoyée.
 * La redessiner efface aussi ce qu'elle contient de caché, comme le lieu où elle a été prise.
 */
export async function squarePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await open(url);
    const { naturalWidth: width, naturalHeight: height } = image;
    const side = Math.min(width, height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIDE;
    const context = canvas.getContext("2d")!;
    // Un PNG transparent aurait un fond noir en JPEG
    context.fillStyle = "#fff";
    context.fillRect(0, 0, SIDE, SIDE);
    context.imageSmoothingQuality = "high";
    // Dans un portrait, le visage est plutôt en haut
    context.drawImage(image, (width - side) / 2, (height - side) * 0.4, side, side, 0, 0, SIDE, SIDE);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
