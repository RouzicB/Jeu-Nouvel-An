import QRCode from "qrcode";

/** QR code dessiné par le serveur, sans fond : il s'imprime sur le papier de la slide. À poser sur du clair, avec un peu de vide autour, sinon les téléphones ne le lisent pas. */
export default function QrCode({ value }: Readonly<{ value: string }>) {
  const { size, data } = QRCode.create(value, { errorCorrectionLevel: "M" }).modules;
  let path = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) path += `M${x} ${y}h1v1h-1z`;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="block size-full" role="img" aria-label={`QR code vers ${value}`} shapeRendering="crispEdges">
      <path d={path} className="fill-encre" />
    </svg>
  );
}
